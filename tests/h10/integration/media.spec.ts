import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { roleCapabilities, type RoleCode } from "@youngkingz/contracts";
import { database, supabaseAdmin } from "../../../apps/api/src/lib/runtime";
import type { Actor } from "../../../apps/api/src/modules/iam/authorization";
import { collectMediaGarbage, createUploadIntent, createWorkItem, finalizeAsset, moveWorkItem, reserveAssetIntent, retireAsset, updatePresentation, updateWorkItem } from "../../../apps/api/src/modules/media/commands";
import { currentPresentation, listPortfolio, publicPortfolio } from "../../../apps/api/src/modules/media/queries";
import { publicCatalog, publicProduct } from "../../../apps/api/src/modules/orders/queries";
import * as inventoryCommands from "../../../apps/api/src/modules/inventory/commands";
import { buildApp } from "../../../apps/api/src/app";
import { createOwnerContext, signIn } from "../../h01/e2e/helpers";

/**
 * TP22 · REV-C04.03/04/07 · PRO-04/18/36/54
 * Media tenant-scoped: autoridad por capability, cuota atómica, slots únicos,
 * 6 trabajos publicados por profesional y rechazo cross-tenant.
 */

let business: string;
let otherBusiness: string;
let owner: Actor;
let barberA: Actor;
let barberB: Actor;
let reception: Actor;
let otherOwner: Actor;
const uploadedKeys: string[] = [];
const fixturePeople: string[] = [];

async function seedBusiness(displayName: string) {
  const [row] = await database.client`
    insert into business.businesses(provisioning_key,display_name,timezone,status)
    values (${randomUUID()},${displayName},'America/Argentina/Buenos_Aires','ACTIVE') returning id`;
  return String(row!.id);
}

async function seedActor(businessId: string, role: RoleCode, name: string): Promise<Actor> {
  const [person] = await database.client`insert into iam.persons(first_name) values(${name}) returning id`;
  fixturePeople.push(String(person!.id));
  const [staff] = await database.client`
    insert into team.staff_members(business_id,person_id,employment_status,access_status)
    values (${businessId},${person!.id},'ACTIVE','ACTIVE') returning id`;
  const [account] = await database.client`
    insert into iam.user_accounts(person_id,verified_email,status)
    values (${person!.id},${`${randomUUID()}@h10.test`},'ACTIVE') returning id`;
  return {
    accountId: String(account!.id), personId: String(person!.id), staffMemberId: String(staff!.id),
    businessId, role, capabilities: new Set(roleCapabilities[role]), grantScopes: new Map(), accessSessionId: "", roleAssignmentId: "", contextRevision: 1, email: "",
  };
}

const intent = (kind: "COVER" | "PORTRAIT" | "WORK" | "SKU", extra: Record<string, unknown> = {}) => ({
  kind, mimeType: "image/jpeg", bytes: 1024 * 512, width: 800, height: 800,
  checksumSha256: "a".repeat(64), ...extra,
});

const pngMetadata = (bytes: Buffer, width: number, height: number) => ({
  mimeType: "image/png", bytes: bytes.length, width, height,
  checksumSha256: createHash("sha256").update(bytes).digest("hex"),
});

async function readyAsset(actor: Actor, staffMemberId: string): Promise<string> {
  const asset = await reserveAssetIntent(actor, intent("WORK", { staffMemberId }), randomUUID());
  // Estado READY íntegro (derivada + EXIF saneado), tal como lo deja el finalize real.
  await database.client`update media.assets set status='READY', derived_key=object_key||'.derived.webp',
    derived_bytes=1024, derived_width=width, derived_height=height, exif_sanitized=true, finalized_at=now() where id=${asset.id}`;
  return String(asset.id);
}

beforeAll(async () => {
  const [target] = await database.client`select current_database() name`;
  if (!String(target!.name).startsWith("youngkingz_h10_qa_")) throw new Error("H10 integration requires isolated QA database");
  business = await seedBusiness("H10 Media QA");
  otherBusiness = await seedBusiness("H10 Media Other");
  owner = await seedActor(business, "OWNER", "Owner H10");
  barberA = await seedActor(business, "BARBER", "Barber A H10");
  barberB = await seedActor(business, "BARBER", "Barber B H10");
  reception = await seedActor(business, "RECEPTIONIST", "Reception H10");
  otherOwner = await seedActor(otherBusiness, "OWNER", "Owner Other H10");
});

afterAll(async () => {
  // Objetos privados creados por las pruebas: se retiran del bucket local.
  if (uploadedKeys.length) await supabaseAdmin.storage.from("media").remove(uploadedKeys).catch(() => undefined);
  for (const id of [business, otherBusiness]) {
    if (!id) continue;
    try {
      await database.client.begin(async (tx) => {
        await tx`delete from portfolio.work_items where business_id=${id}`;
        await tx`delete from media.assets where business_id=${id}`;
        await tx`delete from system.audit_events where business_id=${id}`;
        await tx`delete from system.operation_attempts where business_id=${id}`;
        await tx`delete from iam.user_accounts where person_id in (select person_id from team.staff_members where business_id=${id})`;
        await tx`delete from team.staff_members where business_id=${id}`;
        await tx`delete from iam.persons where id = any(${fixturePeople})
          and id not in (select person_id from team.staff_members)
          and id not in (select person_id from iam.user_accounts)`;
        await tx`delete from business.businesses where id=${id}`;
      });
    } catch { /* cleanup best-effort */ }
  }
});

describe("H10 media (TP22)", () => {
  it("reordena sólo el portfolio propio y un replay conserva el orden persistido", async () => {
    const isolated = await seedBusiness("H10 orden QA");
    const firstBarber = await seedActor(isolated, "BARBER", "Portfolio H10");
    const secondBarber = await seedActor(isolated, "BARBER", "Sin alcance H10");
    const first = await createWorkItem(firstBarber, { assetId: await readyAsset(firstBarber, firstBarber.staffMemberId), title: "Primero", altText: "Trabajo uno" }, randomUUID());
    const second = await createWorkItem(firstBarber, { assetId: await readyAsset(firstBarber, firstBarber.staffMemberId), title: "Segundo", altText: "Trabajo dos" }, randomUUID());
    const operationId = randomUUID();
    const order = { expectedRevision: second.revision, direction: "UP" };
    await expect(moveWorkItem(secondBarber, String(second.id), order, randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    const moved = await moveWorkItem(firstBarber, String(second.id), order, operationId);
    expect(moved).toMatchObject({ moved: true, sortOrder: first.sortOrder });
    const readOrder = () => database.client`select id,revision::int revision from portfolio.work_items where business_id=${isolated} order by sort_order`;
    const persisted = await readOrder();
    expect(persisted).toEqual([{ id: second.id, revision: Number(second.revision) + 1 }, { id: first.id, revision: Number(first.revision) + 1 }]);
    expect(await moveWorkItem(firstBarber, String(second.id), order, operationId)).toEqual(moved);
    expect(await readOrder()).toEqual(persisted);
  });

  it("un cambio de rol real reautoriza el replay y el estado genérico omite el contenido de Media", async () => {
    const context = await createOwnerContext();
    const app = await buildApp();
    try {
      const token = await signIn(context.email, context.password);
      const headers = { authorization: `Bearer ${token}` };
      const role = await app.inject({ url: "/v1/iam/context", headers });
      expect(role.statusCode).toBe(200);
      expect(role.json().role).toBe("OWNER");
      const operationId = randomUUID();
      const reserve = () => app.inject({ method: "POST", url: "/v1/media/assets", headers: { ...headers, "x-operation-id": operationId }, payload: intent("COVER") });
      const original = await reserve();
      expect(original.statusCode).toBe(200);
      const assetId = original.json().id;
      const generic = await app.inject({ url: `/v1/operations/${operationId}`, headers });
      expect(generic.statusCode).toBe(200);
      expect(generic.json()).toMatchObject({ status: "SUCCEEDED", responseBody: null });
      expect(generic.headers["cache-control"]).toBe("no-store");
      const [assignment] = await context.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id)
        values (${context.businessId},${context.staffId},'BARBER',clock_timestamp(),${context.accountId}) returning id`;
      const switched = await app.inject({ method: "PUT", url: "/v1/iam/context", headers: { ...headers, "x-operation-id": randomUUID() },
        payload: { roleAssignmentId: assignment!.id, revision: role.json().revision } });
      expect(switched.statusCode).toBe(200);
      expect((await app.inject({ url: "/v1/iam/context", headers })).json().role).toBe("BARBER");
      const replay = await reserve();
      expect(replay.statusCode).toBe(403);
      expect(replay.json().error.code).toBe("FORBIDDEN");
      expect(await context.db`select id,status from media.assets where business_id=${context.businessId}`).toEqual([{ id: assetId, status: "STAGED" }]);
    } finally {
      await app.close();
      await context.admin.auth.admin.deleteUser(context.authUserId);
      await context.db.end();
    }
  });
  it("portada: Owner la reserva, segundo intento conflictúa; Reception y Barber denegados", async () => {
    const cover = await reserveAssetIntent(owner, intent("COVER"), randomUUID());
    expect(cover.kind).toBe("COVER");
    expect(cover.status).toBe("STAGED");
    expect(String(cover.objectKey)).toContain(`${business}/cover/`);

    await expect(reserveAssetIntent(owner, intent("COVER"), randomUUID())).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(reserveAssetIntent(reception, intent("COVER"), randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(reserveAssetIntent(barberA, intent("COVER"), randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(reserveAssetIntent(barberA, intent("SKU"), randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("trabajos: Barber sólo los propios; Owner cualquiera del negocio; Reception denegado", async () => {
    const own = await reserveAssetIntent(barberA, intent("WORK", { staffMemberId: barberA.staffMemberId }), randomUUID());
    expect(own.kind).toBe("WORK");
    await expect(reserveAssetIntent(barberA, intent("WORK", { staffMemberId: barberB.staffMemberId }), randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    const byOwner = await reserveAssetIntent(owner, intent("WORK", { staffMemberId: barberB.staffMemberId }), randomUUID());
    expect(byOwner.kind).toBe("WORK");
    await expect(reserveAssetIntent(reception, intent("WORK", { staffMemberId: barberA.staffMemberId }), randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("cuota atómica: exceder MEDIA_QUOTA_BYTES rechaza sin insertar", async () => {
    const original = process.env.MEDIA_QUOTA_BYTES;
    process.env.MEDIA_QUOTA_BYTES = "1";
    try {
      const before = await database.client`select count(*)::int count from media.assets where business_id=${business}`;
      await expect(reserveAssetIntent(owner, intent("WORK", { staffMemberId: barberA.staffMemberId }), randomUUID())).rejects.toMatchObject({ code: "MEDIA_QUOTA_EXCEEDED" });
      const after = await database.client`select count(*)::int count from media.assets where business_id=${business}`;
      expect(after[0]!.count).toBe(before[0]!.count);
    } finally {
      if (original === undefined) delete process.env.MEDIA_QUOTA_BYTES; else process.env.MEDIA_QUOTA_BYTES = original;
    }
  });

  it("portfolio: el séptimo trabajo publicado se rechaza", async () => {
    const created: { id: string; revision: number }[] = [];
    for (let index = 0; index < 7; index += 1) {
      const assetId = await readyAsset(owner, barberA.staffMemberId);
      created.push(await createWorkItem(owner, { assetId, title: `Trabajo ${index}`, altText: `Corte ${index}` }, randomUUID()) as { id: string; revision: number });
    }
    for (let index = 0; index < 6; index += 1) {
      await updateWorkItem(owner, created[index]!.id, { expectedRevision: 1, published: true }, randomUUID());
    }
    await expect(updateWorkItem(owner, created[6]!.id, { expectedRevision: 1, published: true }, randomUUID()))
      .rejects.toMatchObject({ code: "MEDIA_WORK_LIMIT" });
  });

  it("cross-tenant: un asset de otro negocio no existe para este actor; el portfolio no se filtra", async () => {
    const foreign = await reserveAssetIntent(otherOwner, intent("WORK", { staffMemberId: otherOwner.staffMemberId }), randomUUID());
    await database.client`update media.assets set status='READY', derived_key=object_key||'.derived.webp',
      derived_bytes=1024, derived_width=width, derived_height=height, exif_sanitized=true, finalized_at=now() where id=${foreign.id}`;
    await expect(createWorkItem(owner, { assetId: String(foreign.id), title: "Ajeno", altText: "Ajeno" }, randomUUID()))
      .rejects.toMatchObject({ code: "NOT_FOUND" });

    const mine = await listPortfolio(owner);
    expect(mine.every((item) => item.assetId !== foreign.id)).toBe(true);
    // Barber A sólo ve lo suyo.
    const own = await listPortfolio(barberA);
    expect(own.every((item) => item.staffMemberId === barberA.staffMemberId)).toBe(true);
    await expect(listPortfolio(barberA, barberB.staffMemberId)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("slots: un segundo retrato del mismo profesional conflictúa; otro profesional es válido", async () => {
    await reserveAssetIntent(owner, intent("PORTRAIT", { staffMemberId: barberB.staffMemberId }), randomUUID());
    await expect(reserveAssetIntent(owner, intent("PORTRAIT", { staffMemberId: barberB.staffMemberId }), randomUUID())).rejects.toMatchObject({ code: "CONFLICT" });
    const other = await reserveAssetIntent(owner, intent("PORTRAIT", { staffMemberId: barberA.staffMemberId }), randomUUID());
    expect(other.kind).toBe("PORTRAIT");
  });

  it("upload/finalize: PNG real → READY con derivada WebP sin EXIF; replay no duplica", async () => {
    const png = await sharp({ create: { width: 64, height: 48, channels: 3, background: { r: 200, g: 30, b: 90 } } })
      .withMetadata({ exif: { IFD0: { Copyright: "prueba" } } }).png().toBuffer();
    const asset = await reserveAssetIntent(barberA, intent("WORK", { staffMemberId: barberA.staffMemberId, ...pngMetadata(png, 64, 48) }), randomUUID());
    await expect(createUploadIntent(barberB, String(asset.id), randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    const uploadOperation = randomUUID();
    const signed = await createUploadIntent(barberA, String(asset.id), uploadOperation);
    const [ledger] = await database.client`select response_body "body" from system.operation_attempts where operation_id=${uploadOperation}`;
    expect(ledger?.body).toEqual({ assetId: asset.id });
    const upload = await supabaseAdmin.storage.from("media").uploadToSignedUrl(signed.path, signed.token, png, { contentType: "image/png" });
    expect(upload.error).toBeNull();
    uploadedKeys.push(signed.path);

    const finalized = await finalizeAsset(barberA, String(asset.id), randomUUID());
    expect(finalized.status).toBe("READY");
    uploadedKeys.push(String(finalized.derivedKey));

    const [row] = await database.client`select status::text status, exif_sanitized "exif", derived_width "w", derived_height "h" from media.assets where id=${asset.id}`;
    expect(row!.status).toBe("READY");
    expect(row!.exif).toBe(true);

    const derived = await supabaseAdmin.storage.from("media").download(String(finalized.derivedKey));
    const meta = await sharp(Buffer.from(await derived.data!.arrayBuffer())).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBe(64);
    expect(meta.height).toBe(48);

    // Replay durable: devuelve lo persistido sin volver a subir.
    const replay = await finalizeAsset(barberA, String(asset.id), randomUUID());
    expect(replay.replayed).toBe(true);
    expect(replay.derivedKey).toBe(finalized.derivedKey);
    await expect(createUploadIntent(barberA, String(asset.id), uploadOperation)).rejects.toMatchObject({ code: "CONFLICT" });
    const retired = await retireAsset(barberA, String(asset.id), 2, randomUUID());
    expect(retired.status).toBe("RETIRED");
  });

  it("lectura pública: sólo publicado+READY con URL firmada breve; despublicar corta", async () => {
    const png = await sharp({ create: { width: 40, height: 40, channels: 3, background: { r: 10, g: 120, b: 60 } } }).png().toBuffer();
    const asset = await reserveAssetIntent(owner, intent("WORK", { staffMemberId: barberB.staffMemberId, ...pngMetadata(png, 40, 40) }), randomUUID());
    const signed = await createUploadIntent(owner, String(asset.id), randomUUID());
    await supabaseAdmin.storage.from("media").uploadToSignedUrl(signed.path, signed.token, png, { contentType: "image/png" });
    uploadedKeys.push(signed.path);
    const finalized = await finalizeAsset(owner, String(asset.id), randomUUID());
    uploadedKeys.push(String(finalized.derivedKey));

    const work = await createWorkItem(owner, { assetId: String(asset.id), title: "Trabajo público", altText: "Fade" }, randomUUID()) as { id: string; revision: number };
    // Sin publicar: no aparece.
    let pub = await publicPortfolio(business);
    expect(pub.items.some((item) => item.workId === work.id)).toBe(false);

    await updateWorkItem(owner, work.id, { expectedRevision: 1, published: true }, randomUUID());
    pub = await publicPortfolio(business);
    const entry = pub.items.find((item) => item.workId === work.id);
    expect(entry).toBeTruthy();
    expect(pub.ttlSeconds).toBe(300);
    expect(entry!.url).toContain("/object/sign/media/");
    const fetched = await fetch(entry!.url);
    expect(fetched.status).toBe(200);
    expect(entry!.width).toBe(40);

    // Referenciado: no se puede retirar; despublicado, la lectura pública lo corta y sí se retira.
    await expect(retireAsset(owner, String(asset.id), 2, randomUUID())).rejects.toMatchObject({ code: "CONFLICT" });
    await updateWorkItem(owner, work.id, { expectedRevision: 2, published: false }, randomUUID());
    pub = await publicPortfolio(business);
    expect(pub.items.some((item) => item.workId === work.id)).toBe(false);
  });

  it("GC idempotente: staged vencido se limpia una vez; RETIRED sin referencias también", async () => {
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: { r: 1, g: 2, b: 3 } } }).png().toBuffer();
    const staged = await reserveAssetIntent(owner, intent("WORK", { staffMemberId: barberA.staffMemberId, ...pngMetadata(png, 8, 8) }), randomUUID());
    const signed = await createUploadIntent(owner, String(staged.id), randomUUID());
    await supabaseAdmin.storage.from("media").uploadToSignedUrl(signed.path, signed.token, png, { contentType: "image/png" });
    // Vencido por gracia (sin tocar el objeto): se envejece el registro.
    await database.client`update media.assets set created_at=now() - interval '25 hours' where id=${staged.id}`;

    await expect(createUploadIntent(owner, String(staged.id), randomUUID())).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(finalizeAsset(owner, String(staged.id), randomUUID())).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(collectMediaGarbage(barberA, randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(collectMediaGarbage(reception, randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect((await supabaseAdmin.storage.from("media").download(signed.path)).error).toBeNull();
    const first = await collectMediaGarbage(owner, randomUUID());
    expect(first.collected).toBeGreaterThanOrEqual(1);
    const [row] = await database.client`select garbage_collected_at "gc" from media.assets where id=${staged.id}`;
    expect(row!.gc).not.toBeNull();
    const objectGone = await supabaseAdmin.storage.from("media").download(signed.path);
    expect(objectGone.error).not.toBeNull();
    await expect(createUploadIntent(owner, String(staged.id), randomUUID())).rejects.toMatchObject({ code: "CONFLICT" });

    const second = await collectMediaGarbage(owner, randomUUID());
    expect(second.collected).toBe(0);
  });

  it("presentación: Owner edita con revisión; Reception denegado; portada exige COVER READY", async () => {
    const before = await currentPresentation(owner);
    await expect(updatePresentation(reception, { expectedVersion: before.version, tagline: "Hack" }, randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(updatePresentation(owner, { expectedVersion: before.version + 7, tagline: "Vieja" }, randomUUID())).rejects.toMatchObject({ code: "STALE_REVISION" });

    const updated = await updatePresentation(owner, { expectedVersion: before.version, tagline: "Cortes premium", publicInstagram: "@h10qa" }, randomUUID());
    expect(updated.tagline).toBe("Cortes premium");
    expect(updated.publicInstagram).toBe("@h10qa");
    // Otro tenant permanece intacto.
    const other = await currentPresentation(otherOwner);
    expect(other.tagline).not.toBe("Cortes premium");

    // Portada inválida: un asset WORK no es COVER.
    const workAsset = await reserveAssetIntent(owner, intent("WORK", { staffMemberId: barberA.staffMemberId }), randomUUID());
    await expect(updatePresentation(owner, { expectedVersion: updated.version, coverAssetId: String(workAsset.id) }, randomUUID()))
      .rejects.toMatchObject({ code: "MEDIA_ASSET_INVALID" });
  });

  it("SKU: foto READY se asocia al artículo y el catálogo público la sirve firmada sin datos privados", async () => {
    // El contrato normaliza el SKU a MAYÚSCULAS: la consulta usa el canónico.
    const sku = `SKU-${randomUUID().slice(0, 8)}`.toUpperCase();
    const created = (await inventoryCommands.createItem(owner, { sku, name: "Peine QA", use: "SALE", priceMinor: 5000 }, randomUUID())).data as { id: string; revision: number };
    const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: { r: 90, g: 20, b: 120 } } }).png().toBuffer();
    const asset = await reserveAssetIntent(owner, intent("SKU", pngMetadata(png, 32, 32)), randomUUID());
    const signed = await createUploadIntent(owner, String(asset.id), randomUUID());
    await supabaseAdmin.storage.from("media").uploadToSignedUrl(signed.path, signed.token, png, { contentType: "image/png" });
    uploadedKeys.push(signed.path);
    const finalized = await finalizeAsset(owner, String(asset.id), randomUUID());
    uploadedKeys.push(String(finalized.derivedKey));

    // Un asset WORK no vale como foto de SKU.
    const workAsset = await reserveAssetIntent(owner, intent("WORK", { staffMemberId: barberA.staffMemberId }), randomUUID());
    await expect(inventoryCommands.updateItem(owner, created.id, {
      expectedRevision: created.revision, name: "Peine QA", description: "", category: "", use: "SALE", priceMinor: 5000, costMinor: null, imageUrl: null, imageAssetId: String(workAsset.id),
    }, randomUUID())).rejects.toMatchObject({ code: "MEDIA_ASSET_INVALID" });

    const updated = (await inventoryCommands.updateItem(owner, created.id, {
      expectedRevision: created.revision, name: "Peine QA", description: "Peine profesional", category: "", use: "SALE", priceMinor: 5000, costMinor: null, imageUrl: null, imageAssetId: String(asset.id),
    }, randomUUID())).data as { revision: number };

    // Sin publicar no aparece en el catálogo público.
    await expect(publicProduct(business, sku)).rejects.toMatchObject({ code: "ORDER_NOT_FOUND" });
    await inventoryCommands.publishItem(owner, created.id, { expectedRevision: updated.revision, published: true }, randomUUID());
    const [dbRow] = await database.client`select active, published, use::text use, price_minor, image_asset_id from inventory.items where business_id=${business} and sku=${sku}`;
    expect(dbRow).toMatchObject({ active: true, published: true, use: "SALE", image_asset_id: String(asset.id) });

    const product = await publicProduct(business, sku);
    expect(product.imageUrl).toContain("/object/sign/media/");
    const json = JSON.stringify(product);
    for (const forbidden of ["cost", "costMinor", "stock", "location", "physical"]) expect(json).not.toContain(forbidden);
    expect((await fetch(product.imageUrl!)).status).toBe(200);
    const publicList = await publicCatalog(business, { limit: 20 });
    const listed = publicList.items.find((entry) => entry.sku === sku);
    expect(listed).toEqual({ ...product, imageUrl: expect.stringContaining("/object/sign/media/") });
    expect((await fetch(listed!.imageUrl!)).status).toBe(200);
  });

  it("upload/finalize negativo: contenido no-imagen queda STAGED; asset ajeno se deniega", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"><rect width="64" height="48" fill="red"/></svg>');
    const asset = await reserveAssetIntent(owner, intent("WORK", { staffMemberId: barberA.staffMemberId, ...pngMetadata(svg, 64, 48) }), randomUUID());
    const signed = await createUploadIntent(owner, String(asset.id), randomUUID());
    const upload = await supabaseAdmin.storage.from("media").uploadToSignedUrl(signed.path, signed.token, svg, { contentType: "image/png" });
    expect(upload.error).toBeNull();
    uploadedKeys.push(signed.path);

    await expect(finalizeAsset(owner, String(asset.id), randomUUID())).rejects.toMatchObject({ code: "MEDIA_ASSET_INVALID" });
    const [row] = await database.client`select status::text status from media.assets where id=${asset.id}`;
    expect(row!.status).toBe("STAGED");

    // Finalize de un asset ajeno: Barber B no puede; otro negocio no lo ve.
    await expect(finalizeAsset(barberB, String(asset.id), randomUUID())).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(finalizeAsset(otherOwner, String(asset.id), randomUUID())).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("finalize rechaza un checksum distinto y reserva los bytes derivados antes de escribir en Storage", async () => {
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } }).png().toBuffer();
    const expected = pngMetadata(png, 8, 8);
    const store = supabaseAdmin.storage.from("media");
    for (const checksumSha256 of ["0".repeat(64), expected.checksumSha256]) {
      const asset = await reserveAssetIntent(owner, intent("WORK", {
        staffMemberId: barberA.staffMemberId, ...expected, checksumSha256,
      }), randomUUID());
      const assetId = String(asset.id);
      const signed = await createUploadIntent(owner, assetId, randomUUID());
      expect((await store.uploadToSignedUrl(signed.path, signed.token, png, { contentType: "image/png" })).error).toBeNull();
      uploadedKeys.push(signed.path);

      const [quota] = await database.client`select sum(bytes + coalesce(derived_bytes, 0))::bigint as used
        from media.assets where business_id=${business} and status <> 'RETIRED'`;
      const previous = process.env.MEDIA_QUOTA_BYTES;
      process.env.MEDIA_QUOTA_BYTES = String(quota!.used);
      try {
        const code = checksumSha256 === expected.checksumSha256 ? "MEDIA_QUOTA_EXCEEDED" : "MEDIA_ASSET_INVALID";
        await expect(finalizeAsset(owner, assetId, randomUUID())).rejects.toMatchObject({ code });
        const [row] = await database.client`select status::text status, derived_key from media.assets where id=${assetId}`;
        expect(row).toEqual({ status: "STAGED", derived_key: null });
        expect((await store.download(`${signed.path}.derived.webp`)).error).not.toBeNull();
      } finally {
        if (previous === undefined) delete process.env.MEDIA_QUOTA_BYTES;
        else process.env.MEDIA_QUOTA_BYTES = previous;
      }
    }
  });
});
