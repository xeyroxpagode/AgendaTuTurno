import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { DomainError, MEDIA_MAX_PUBLISHED_WORKS, businessPresentationSchema, mediaAssetIntentSchema, workItemCreateSchema, workItemUpdateSchema } from "@youngkingz/contracts";
import type { Actor } from "../iam/authorization.js";
import { assertActorStillAuthorized } from "../iam/staff-authority.js";
import { executeOperation, audit, type Tx } from "../system/operations.js";
import { database, supabaseAdmin } from "../../lib/runtime.js";
import { validateAndDerive } from "./imaging.js";

export const STAGING_TTL_HOURS = 24;
const SIGNED_UPLOAD_TTL_HOURS = 2;
const STAGING_TTL = `${STAGING_TTL_HOURS} hours`;
const UPLOAD_ISSUANCE_WINDOW = `${STAGING_TTL_HOURS - SIGNED_UPLOAD_TTL_HOURS} hours`;

/**
 * H10 · Media (TP22).
 *
 * Autoridad (derivada de capabilities reales, nunca del body):
 *  · media.manage      → negocio completo (portada, SKU, cualquier trabajo del equipo).
 *  · media.self.manage → únicamente el material propio del profesional (Barber).
 *  · Reception y Client no tienen media: sólo leen lo publicado.
 *
 * Cuota: reserva atómica de bytes bajo advisory lock del negocio. Los bytes
 * reales viven en Storage privado; esta tabla sólo registra metadata.
 */

/** Cuota local configurable y revisable cuando el proveedor confirme la real. */
export function mediaQuotaBytes(): number {
  const value = Number(process.env.MEDIA_QUOTA_BYTES ?? 100 * 1024 * 1024);
  return Number.isFinite(value) && value > 0 ? value : 100 * 1024 * 1024;
}

async function lockMedia(tx: Tx, businessId: string) {
  await tx`select pg_advisory_xact_lock(hashtextextended(${businessId + ":media"}, 405))`;
}

async function assertMediaQuota(tx: Tx, businessId: string, additionalBytes: number) {
  const [quota] = await tx`select coalesce(sum(bytes + coalesce(derived_bytes,0)),0)::bigint total
    from media.assets where business_id=${businessId} and status<>'RETIRED'`;
  const used = Number(quota!.total);
  const limit = mediaQuotaBytes();
  if (used + additionalBytes > limit) {
    throw new DomainError("MEDIA_QUOTA_EXCEEDED", "No hay cuota de almacenamiento para este contenido", 409, { used, limit });
  }
}

async function assertStaff(tx: Tx, actor: Actor, staffMemberId: string) {
  const [staff] = await tx`select id from team.staff_members where business_id=${actor.businessId} and id=${staffMemberId} and employment_status='ACTIVE' and access_status='ACTIVE'`;
  if (!staff) throw new DomainError("NOT_FOUND", "Professional not found in this Business", 404);
}

function authority(actor: Actor) {
  const manage = actor.capabilities.has("media.manage");
  const self = actor.capabilities.has("media.self.manage");
  if (!manage && !self) throw new DomainError("FORBIDDEN", "Missing capability: media.manage", 403);
  return { manage, self };
}

export async function reserveAssetIntent(actor: Actor, body: unknown, operationId: string) {
  const input = mediaAssetIntentSchema.parse(body);
  const staffOwner = input.kind === "WORK" || input.kind === "PORTRAIT" ? input.staffMemberId! : null;
  const result = await executeOperation({ actor, operationId, command: "media.asset.reserve", payload: input,
    authorizeReplay: (tx) => assertAssetAuthority(tx, actor, staffOwner),
  }, async (tx) => {
    await lockMedia(tx, actor.businessId);
    await assertAssetAuthority(tx, actor, staffOwner);
    if (staffOwner) await assertStaff(tx, actor, staffOwner);

    // Cuota acumulada REAL de assets vigentes: original + derivada (retirados no cuentan).
    await assertMediaQuota(tx, actor.businessId, input.bytes);

    // Slots únicos (portada / retrato): el índice único también lo garantiza.
    if (input.kind === "COVER" || input.kind === "PORTRAIT") {
      const existing = input.kind === "COVER"
        ? await tx`select id from media.assets where business_id=${actor.businessId} and kind='COVER' and status<>'RETIRED'`
        : await tx`select id from media.assets where business_id=${actor.businessId} and kind='PORTRAIT' and staff_member_id=${staffOwner} and status<>'RETIRED'`;
      if (existing.length) throw new DomainError("CONFLICT", "Ya existe ese contenido vigente. Retirás el anterior antes de subir otro.", 409);
    }

    const objectKey = `${actor.businessId}/${input.kind.toLowerCase()}/${randomUUID()}`;
    const [asset] = await tx`
      insert into media.assets(business_id,kind,owner_kind,staff_member_id,object_key,mime_type,bytes,width,height,checksum_sha256,alt_text,status,created_by_account_id)
      values (${actor.businessId},${input.kind},${staffOwner ? "STAFF" : "BUSINESS"},${staffOwner},${objectKey},${input.mimeType},${input.bytes},${input.width},${input.height},${input.checksumSha256},${input.altText ?? null},'STAGED',${actor.accountId})
      returning id,kind,status,object_key "objectKey",revision::int revision,bytes::int bytes`;
    await audit(tx, { actor, operationId, action: "media.asset.reserved", capability: "media.manage", resourceType: "MEDIA_ASSET", resourceId: asset!.id as string, changes: { kind: input.kind, bytes: input.bytes } });
    return asset!;
  });
  return result.data;
}

/** Autoridad sobre un asset concreto: negocio o el propio profesional. */
async function assertAssetAuthority(tx: Tx, actor: Actor, staffMemberId: unknown) {
  const { manage, self } = authority(actor);
  if (manage) return assertActorStillAuthorized(tx, actor, "media.manage");
  if (self && staffMemberId === actor.staffMemberId) return assertActorStillAuthorized(tx, actor, "media.self.manage");
  throw new DomainError("FORBIDDEN", "Sólo podés gestionar tu propio contenido", 403);
}

async function authorizeStoredMedia(tx: Tx, actor: Actor, id: string, kind: "asset" | "work") {
  const [item] = kind === "asset"
    ? await tx`select staff_member_id "staffMemberId" from media.assets where business_id=${actor.businessId} and id=${id} for share`
    : await tx`select staff_member_id "staffMemberId" from portfolio.work_items where business_id=${actor.businessId} and id=${id} for share`;
  if (!item) throw new DomainError("NOT_FOUND", "Media item not found", 404);
  await assertAssetAuthority(tx, actor, item.staffMemberId);
}

const bucket = () => supabaseAdmin.storage.from("media");

async function stagedUploadPath(tx: Tx, actor: Actor, assetId: string) {
  const [asset] = await tx`select object_key "objectKey",staff_member_id "staffMemberId",status::text status,
    created_at + ${UPLOAD_ISSUANCE_WINDOW}::interval > clock_timestamp() and garbage_collected_at is null "canIssue"
    from media.assets where business_id=${actor.businessId} and id=${assetId} for share`;
  if (!asset) throw new DomainError("NOT_FOUND", "Media asset not found", 404);
  await assertAssetAuthority(tx, actor, asset.staffMemberId);
  if (asset.status !== "STAGED") throw new DomainError("CONFLICT", "El contenido ya fue finalizado", 409);
  if (!asset.canIssue) throw new DomainError("CONFLICT", "Venció el plazo para subir este contenido", 409);
  return String(asset.objectKey);
}

/**
 * TP23 · REV-C04.06 · Intent de subida: URL firmada breve hacia el bucket
 * privado con clave opaca generada por el servidor. Nunca una URL externa.
 */
export async function createUploadIntent(actor: Actor, assetId: string, operationId: string) {
  await executeOperation({ actor, operationId, command: "media.asset.upload_intent", payload: { assetId },
    authorizeReplay: (tx) => authorizeStoredMedia(tx, actor, assetId, "asset"),
  }, async (tx) => {
    await stagedUploadPath(tx, actor, assetId);
    await audit(tx, { actor, operationId, action: "media.asset.upload_intent", capability: "media.manage", resourceType: "MEDIA_ASSET", resourceId: assetId });
    return { assetId };
  });
  return await database.client.begin(async (tx) => {
    const path = await stagedUploadPath(tx, actor, assetId);
    const signed = await bucket().createSignedUploadUrl(path);
    if (signed.error || !signed.data) throw new DomainError("EXTERNAL_OUTCOME_UNKNOWN", "No pudimos preparar la subida", 502);
    return { assetId, path: signed.data.path, token: signed.data.token };
  });
}

/**
 * TP23 · Finalize durable: valida bytes REALES del objeto staged, decoder,
 * dimensiones, límites y genera la derivada sin EXIF. Ante cualquier error el
 * asset permanece STAGED (reintentable) y nunca se publica.
 */
export async function finalizeAsset(actor: Actor, assetId: string, operationId: string) {
  return executeOperation({ actor, operationId, command: "media.asset.finalize", payload: { assetId },
    authorizeReplay: (tx) => authorizeStoredMedia(tx, actor, assetId, "asset"),
  }, async (tx) => {
    await lockMedia(tx, actor.businessId);
    const [asset] = await tx`select id,object_key "objectKey",staff_member_id "staffMemberId",status::text status,mime_type "mimeType",bytes::int bytes,width,height,checksum_sha256 "checksumSha256",derived_key "derivedKey",derived_width "derivedWidth",derived_height "derivedHeight",
      created_at + ${STAGING_TTL}::interval > clock_timestamp() and garbage_collected_at is null "stagingActive"
      from media.assets where business_id=${actor.businessId} and id=${assetId} for update`;
    if (!asset) throw new DomainError("NOT_FOUND", "Media asset not found", 404);
    await assertAssetAuthority(tx, actor, asset.staffMemberId);
    // Replay durable: ya finalizado devuelve lo persistido sin re-subir.
    if (asset.status === "READY") {
      return { assetId, status: "READY", derivedKey: asset.derivedKey, derivedWidth: asset.derivedWidth, derivedHeight: asset.derivedHeight, replayed: true };
    }
    if (asset.status !== "STAGED") throw new DomainError("CONFLICT", "El contenido no está en staging", 409);
    if (!asset.stagingActive) throw new DomainError("CONFLICT", "Venció el plazo para finalizar este contenido", 409);

    const downloaded = await bucket().download(String(asset.objectKey));
    if (downloaded.error || !downloaded.data) throw new DomainError("MEDIA_ASSET_INVALID", "No encontramos el archivo subido", 400);
    const original = Buffer.from(await downloaded.data.arrayBuffer());
    if (original.length !== Number(asset.bytes) || createHash("sha256").update(original).digest("hex") !== asset.checksumSha256) {
      throw new DomainError("MEDIA_ASSET_INVALID", "El archivo subido no coincide con lo declarado", 400);
    }
    const processed = await validateAndDerive({
      bytes: original, declaredMime: String(asset.mimeType),
      declaredWidth: Number(asset.width), declaredHeight: Number(asset.height),
    });
    await assertMediaQuota(tx, actor.businessId, processed.derived.length);

    // Clave DETERMINISTA: un reintento reescribe el mismo objeto (upsert) y no
    // acumula huérfanos. Si Storage persiste y la transacción SQL falla, el
    // objeto queda bajo una clave recuperable por el replay o por GC.
    const derivedKey = `${asset.objectKey}.derived.webp`;
    const uploaded = await bucket().upload(derivedKey, processed.derived, { contentType: "image/webp", upsert: true });
    if (uploaded.error) throw new DomainError("EXTERNAL_OUTCOME_UNKNOWN", "No pudimos guardar la imagen optimizada", 502);

    const [updated] = await tx`
      update media.assets set status='READY', derived_key=${derivedKey}, derived_bytes=${processed.derived.length},
        derived_width=${processed.derivedWidth}, derived_height=${processed.derivedHeight}, exif_sanitized=true,
        finalized_at=now(), revision=revision+1, updated_at=now()
      where business_id=${actor.businessId} and id=${assetId} and status='STAGED'
      returning id,status::text status,derived_key "derivedKey",derived_width "derivedWidth",derived_height "derivedHeight"`;
    if (!updated) {
      // Storage ya escribió pero el SQL no confirmó: se compensa el objeto y el
      // asset sigue STAGED. El replay vuelve a derivar y reescribe la misma clave.
      await bucket().remove([derivedKey]).catch(() => undefined);
      throw new DomainError("STALE_REVISION", "El contenido cambió durante la finalización", 409);
    }
    await audit(tx, { actor, operationId, action: "media.asset.finalized", capability: "media.manage", resourceType: "MEDIA_ASSET", resourceId: assetId, changes: { derivedBytes: processed.derived.length } });
    return { assetId, status: "READY", derivedKey, derivedWidth: processed.derivedWidth, derivedHeight: processed.derivedHeight, replayed: false };
  }).then((result) => result.data);
}

/**
 * TP24 · Retirada de un asset: sólo sin referencias vigentes (trabajo, portada,
 * retrato o foto de SKU). Las URLs firmadas previas expiran por TTL (≤5 min) y
 * el objeto deja de firmarse desde este momento.
 */
export async function retireAsset(actor: Actor, assetId: string, expectedRevision: number, operationId: string) {
  return executeOperation({ actor, operationId, command: "media.asset.retire", payload: { assetId, expectedRevision },
    authorizeReplay: (tx) => authorizeStoredMedia(tx, actor, assetId, "asset"),
  }, async (tx) => {
    await lockMedia(tx, actor.businessId);
    const [asset] = await tx`select id,staff_member_id "staffMemberId",status::text status,revision::int revision from media.assets where business_id=${actor.businessId} and id=${assetId} for update`;
    if (!asset) throw new DomainError("NOT_FOUND", "Media asset not found", 404);
    await assertAssetAuthority(tx, actor, asset.staffMemberId);
    if (asset.revision !== expectedRevision) throw new DomainError("STALE_REVISION", "El contenido fue modificado", 409);
    if (asset.status === "RETIRED") return { assetId, status: "RETIRED", replayed: true };
    if (asset.status !== "READY") throw new DomainError("CONFLICT", "Sólo se retira contenido finalizado", 409);
    const references = await tx`
      select
        (select count(*) from portfolio.work_items where business_id=${actor.businessId} and asset_id=${assetId}) works,
        (select count(*) from business.businesses where id=${actor.businessId} and cover_asset_id=${assetId}) covers,
        (select count(*) from team.professional_profiles where business_id=${actor.businessId} and portrait_asset_id=${assetId}) portraits,
        (select count(*) from inventory.items where business_id=${actor.businessId} and image_asset_id=${assetId}) skus`;
    const referenced = Number(references[0]!.works) + Number(references[0]!.covers) + Number(references[0]!.portraits) + Number(references[0]!.skus);
    if (referenced > 0) throw new DomainError("CONFLICT", "El contenido está en uso. Retirá la publicación o referencia antes.", 409, references[0]);
    await tx`update media.assets set status='RETIRED', retired_at=now(), revision=revision+1, updated_at=now() where business_id=${actor.businessId} and id=${assetId}`;
    await audit(tx, { actor, operationId, action: "media.asset.retired", capability: "media.manage", resourceType: "MEDIA_ASSET", resourceId: assetId });
    return { assetId, status: "RETIRED", replayed: false };
  }).then((result) => result.data);
}

/**
 * TP24 · GC idempotente: sólo assets sin referencias, RETIRED o STAGED vencidos
 * (gracia configurable), tras doble comprobación y con el lock del negocio.
 * Nunca borra filas históricas ni objetos referenciados.
 */
export async function collectMediaGarbage(actor: Actor, operationId: string) {
  if (!actor.capabilities.has("media.manage")) throw new DomainError("FORBIDDEN", "Missing capability: media.manage", 403);
  return executeOperation({ actor, operationId, command: "media.asset.gc", payload: {},
    authorizeReplay: (tx) => assertActorStillAuthorized(tx, actor, "media.manage"),
  }, async (tx) => {
    await lockMedia(tx, actor.businessId);
    await assertActorStillAuthorized(tx, actor, "media.manage");
    const candidates = await tx`
      select id, object_key "objectKey", derived_key "derivedKey", status::text status
      from media.assets
      where business_id=${actor.businessId} and garbage_collected_at is null
        and status in ('RETIRED','STAGED') and created_at <= clock_timestamp() - ${STAGING_TTL}::interval
        and not exists (select 1 from portfolio.work_items w where w.business_id=${actor.businessId} and w.asset_id=media.assets.id)
        and not exists (select 1 from business.businesses b where b.id=${actor.businessId} and b.cover_asset_id=media.assets.id)
        and not exists (select 1 from team.professional_profiles p where p.business_id=${actor.businessId} and p.portrait_asset_id=media.assets.id)
        and not exists (select 1 from inventory.items i where i.business_id=${actor.businessId} and i.image_asset_id=media.assets.id)
      limit 20
      for update`;
    const removed: string[] = [];
    for (const candidate of candidates) {
      // Incluye la clave derivada DETERMINISTA aunque el SQL no la haya persistido:
      // recupera huérfanos de "Storage escribió / transacción falló".
      const orphanDerived = `${candidate.objectKey}.derived.webp`;
      const keys = [...new Set([candidate.objectKey, candidate.derivedKey, orphanDerived].filter(Boolean) as string[])];
      const deletion = await bucket().remove(keys);
      if (deletion.error) continue; // se reintenta en otra pasada; el lock evita carreras
      await tx`update media.assets set garbage_collected_at=now(), updated_at=now() where business_id=${actor.businessId} and id=${candidate.id}`;
      removed.push(String(candidate.id));
    }
    if (removed.length) await audit(tx, { actor, operationId, action: "media.asset.gc", capability: "media.manage", resourceType: "MEDIA_ASSET", changes: { removed } });
    return { collected: removed.length };
  }).then((result) => result.data);
}

/**
 * TP25 · Reordenamiento TRANSACCIONAL del portfolio (swap con orden temporal
 * para no violar el índice único de publicados). Una operación revisada.
 */
export async function moveWorkItem(actor: Actor, id: string, body: unknown, operationId: string) {
  const input = z.object({ expectedRevision: z.number().int().positive(), direction: z.enum(["UP", "DOWN"]) }).strict().parse(body);
  return executeOperation({ actor, operationId, command: "media.portfolio.move", payload: { id, ...input },
    authorizeReplay: (tx) => authorizeStoredMedia(tx, actor, id, "work"),
  }, async (tx) => {
    await lockMedia(tx, actor.businessId);
    const [item] = await tx`select id,staff_member_id "staffMemberId",sort_order "sortOrder",revision::int revision from portfolio.work_items where business_id=${actor.businessId} and id=${id} for update`;
    if (!item) throw new DomainError("NOT_FOUND", "Work item not found", 404);
    await assertAssetAuthority(tx, actor, item.staffMemberId);
    if (item.revision !== input.expectedRevision) throw new DomainError("STALE_REVISION", "El trabajo fue modificado", 409);
    const [neighbor] = input.direction === "UP"
      ? await tx`select id,sort_order "sortOrder" from portfolio.work_items where business_id=${actor.businessId} and staff_member_id=${item.staffMemberId} and sort_order < ${item.sortOrder} order by sort_order desc limit 1 for update`
      : await tx`select id,sort_order "sortOrder" from portfolio.work_items where business_id=${actor.businessId} and staff_member_id=${item.staffMemberId} and sort_order > ${item.sortOrder} order by sort_order asc limit 1 for update`;
    if (!neighbor) return { moved: false };
    const [max] = await tx`select coalesce(max(sort_order),0)+1 next from portfolio.work_items where business_id=${actor.businessId} and staff_member_id=${item.staffMemberId}`;
    // 1) item → temporal libre, 2) vecino → orden del item, 3) item → orden del vecino.
    await tx`update portfolio.work_items set sort_order=${Number(max!.next)}, revision=revision+1, updated_at=now() where id=${item.id}`;
    await tx`update portfolio.work_items set sort_order=${item.sortOrder}, revision=revision+1, updated_at=now() where id=${neighbor.id}`;
    await tx`update portfolio.work_items set sort_order=${neighbor.sortOrder}, updated_at=now() where id=${item.id}`;
    await audit(tx, { actor, operationId, action: "media.portfolio.moved", capability: "media.manage", resourceType: "WORK_ITEM", resourceId: id, changes: { direction: input.direction } });
    return { moved: true, sortOrder: neighbor.sortOrder };
  }).then((result) => result.data);
}

/**
 * TP25 · REV-C04.01 · Presentación comercial del negocio.
 * Sólo media.manage (Owner). Revisión optimista sobre `businesses.version`.
 * La portada exige un asset COVER READY del mismo negocio.
 */
export async function updatePresentation(actor: Actor, body: unknown, operationId: string) {
  const input = businessPresentationSchema.parse(body);
  return executeOperation({ actor, operationId, command: "business.presentation.update", payload: input,
    authorizeReplay: (tx) => assertAssetAuthority(tx, actor, null),
  }, async (tx) => {
    const [business] = await tx`select id,version::int version from business.businesses where id=${actor.businessId} for update`;
    if (!business) throw new DomainError("NOT_FOUND", "Business not found", 404);
    await assertAssetAuthority(tx, actor, null);
    if (Number(business.version) !== input.expectedVersion) {
      throw new DomainError("STALE_REVISION", "La presentación cambió en otra sesión", 409, { currentVersion: Number(business.version) });
    }
    if (input.coverAssetId) {
      const [cover] = await tx`select id,kind::text kind,status::text status from media.assets where business_id=${actor.businessId} and id=${input.coverAssetId}`;
      if (!cover) throw new DomainError("NOT_FOUND", "Media asset not found", 404);
      if (cover.kind !== "COVER" || cover.status !== "READY") throw new DomainError("MEDIA_ASSET_INVALID", "La portada debe ser un asset COVER finalizado", 400);
    }
    const [updated] = await tx`
      update business.businesses set
        tagline=${input.tagline === undefined ? tx`tagline` : input.tagline},
        location_label=${input.locationLabel === undefined ? tx`location_label` : input.locationLabel},
        public_phone=${input.publicPhone === undefined ? tx`public_phone` : input.publicPhone},
        public_whatsapp=${input.publicWhatsapp === undefined ? tx`public_whatsapp` : input.publicWhatsapp},
        public_instagram=${input.publicInstagram === undefined ? tx`public_instagram` : input.publicInstagram},
        cover_asset_id=${input.coverAssetId === undefined ? tx`cover_asset_id` : input.coverAssetId},
        version=version+1, updated_at=now()
      where id=${actor.businessId} and version=${input.expectedVersion}
      returning version::int version, tagline, location_label "locationLabel", public_phone "publicPhone",
                public_whatsapp "publicWhatsapp", public_instagram "publicInstagram", cover_asset_id "coverAssetId"`;
    if (!updated) throw new DomainError("STALE_REVISION", "La presentación cambió en otra sesión", 409);
    await audit(tx, { actor, operationId, action: "business.presentation.updated", capability: "media.manage", resourceType: "BUSINESS", resourceId: actor.businessId, changes: { version: updated.version } });
    return updated!;
  }).then((result) => result.data);
}

/** Publica/ordena/retira trabajos. 6 publicados por profesional como máximo. */
export async function createWorkItem(actor: Actor, body: unknown, operationId: string) {
  const input = workItemCreateSchema.parse(body);
  const result = await executeOperation({ actor, operationId, command: "media.portfolio.create", payload: input,
    authorizeReplay: (tx) => authorizeStoredMedia(tx, actor, input.assetId, "asset"),
  }, async (tx) => {
    await lockMedia(tx, actor.businessId);
    const [asset] = await tx`select id,staff_member_id "staffMemberId",kind,status from media.assets where business_id=${actor.businessId} and id=${input.assetId} for update`;
    if (!asset) throw new DomainError("NOT_FOUND", "Media asset not found", 404);
    if (asset.kind !== "WORK") throw new DomainError("VALIDATION_ERROR", "El asset no es un trabajo de portfolio", 400);
    if (asset.status !== "READY") throw new DomainError("CONFLICT", "El contenido todavía no está listo", 409);
    await assertAssetAuthority(tx, actor, asset.staffMemberId);
    if (input.serviceId) {
      const [service] = await tx`select id from catalog.services where business_id=${actor.businessId} and id=${input.serviceId}`;
      if (!service) throw new DomainError("NOT_FOUND", "Service not found", 404);
    }
    const [order] = await tx`select coalesce(max(sort_order),-1)+1 next from portfolio.work_items where business_id=${actor.businessId} and staff_member_id=${asset.staffMemberId}`;
    const [created] = await tx`
      insert into portfolio.work_items(business_id,staff_member_id,asset_id,service_id,title,alt_text,sort_order,published,created_by_account_id)
      values (${actor.businessId},${asset.staffMemberId},${input.assetId},${input.serviceId ?? null},${input.title},${input.altText},${Number(order!.next)},false,${actor.accountId})
      returning id,published,sort_order "sortOrder",revision::int revision`;
    await audit(tx, { actor, operationId, action: "media.portfolio.created", capability: "media.manage", resourceType: "WORK_ITEM", resourceId: created!.id as string, changes: { assetId: input.assetId } });
    return created!;
  });
  return result.data;
}

export async function updateWorkItem(actor: Actor, id: string, body: unknown, operationId: string) {
  const input = workItemUpdateSchema.parse(body);
  const result = await executeOperation({ actor, operationId, command: "media.portfolio.update", payload: { id, ...input },
    authorizeReplay: (tx) => authorizeStoredMedia(tx, actor, id, "work"),
  }, async (tx) => {
    await lockMedia(tx, actor.businessId);
    const [item] = await tx`select w.id,w.staff_member_id "staffMemberId",w.published,w.sort_order "sortOrder",w.revision::int revision,w.service_id "serviceId",w.title,w.alt_text "altText",a.status::text "assetStatus" from portfolio.work_items w join media.assets a on a.business_id=w.business_id and a.id=w.asset_id where w.business_id=${actor.businessId} and w.id=${id} for update of w`;
    if (!item) throw new DomainError("NOT_FOUND", "Work item not found", 404);
    await assertAssetAuthority(tx, actor, item.staffMemberId);
    if (item.revision !== input.expectedRevision) throw new DomainError("STALE_REVISION", "El trabajo fue modificado", 409, { currentRevision: item.revision });
    // TP24 · sólo se publica contenido READY y vigente.
    if (input.published === true && item.assetStatus !== "READY") throw new DomainError("CONFLICT", "El contenido no está disponible para publicar", 409);

    if (input.published === true && !item.published) {
      const [count] = await tx`select count(*)::int count from portfolio.work_items where business_id=${actor.businessId} and staff_member_id=${item.staffMemberId} and published`;
      if (Number(count!.count) >= MEDIA_MAX_PUBLISHED_WORKS) {
        throw new DomainError("MEDIA_WORK_LIMIT", `Máximo ${MEDIA_MAX_PUBLISHED_WORKS} trabajos publicados. Retirás uno antes de publicar otro.`, 409, { limit: MEDIA_MAX_PUBLISHED_WORKS });
      }
    }
    const nextOrder = input.sortOrder ?? item.sortOrder;
    if (nextOrder !== item.sortOrder) {
      const [taken] = await tx`select id from portfolio.work_items where business_id=${actor.businessId} and staff_member_id=${item.staffMemberId} and sort_order=${nextOrder} and id<>${id}`;
      if (taken) throw new DomainError("CONFLICT", "Ese orden ya está ocupado por otro trabajo", 409);
    }
    if (input.serviceId) {
      const [service] = await tx`select id from catalog.services where business_id=${actor.businessId} and id=${input.serviceId}`;
      if (!service) throw new DomainError("NOT_FOUND", "Service not found", 404);
    }
    const [updated] = await tx`
      update portfolio.work_items set
        title=${input.title ?? item.title},
        alt_text=${input.altText ?? item.altText},
        published=${input.published ?? item.published},
        sort_order=${nextOrder},
        service_id=${input.serviceId === undefined ? item.serviceId : input.serviceId},
        revision=revision+1, updated_at=now()
      where business_id=${actor.businessId} and id=${id} and revision=${input.expectedRevision}
      returning id,published,sort_order "sortOrder",revision::int revision`;
    if (!updated) throw new DomainError("STALE_REVISION", "El trabajo fue modificado", 409);
    await audit(tx, { actor, operationId, action: "media.portfolio.updated", capability: "media.manage", resourceType: "WORK_ITEM", resourceId: id, changes: { published: updated.published } });
    return updated!;
  });
  return result.data;
}
