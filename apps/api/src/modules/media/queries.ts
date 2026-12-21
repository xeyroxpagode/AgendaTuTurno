import { DomainError } from "@youngkingz/contracts";
import type { Actor } from "../iam/authorization.js";
import { rows, sql } from "../../lib/sql.js";
import { supabaseAdmin } from "../../lib/runtime.js";

/**
 * TP24 · REV-C04.08 · Lectura pública: SÓLO trabajos publicados con asset
 * READY. Devuelve URLs firmadas de la derivada con TTL breve (300 s);
 * despublicar impide nuevas firmas de inmediato y las previas expiran.
 */
import { MEDIA_PUBLIC_URL_TTL_SECONDS, signPublicDerivatives } from "./public-urls.js";

/** TP25 · Presentación comercial editable por el Owner (con URL firmada breve de portada). */
export async function currentPresentation(actor: Actor) {
  if (!actor.capabilities.has("media.manage")) throw new DomainError("FORBIDDEN", "Missing capability: media.manage", 403);
  const [business] = await rows<{
    id: string; displayName: string; tagline: string | null; locationLabel: string | null;
    publicPhone: string | null; publicWhatsapp: string | null; publicInstagram: string | null;
    coverAssetId: string | null; coverUrl: string | null; version: number;
  }>(sql`
    select id, display_name "displayName", tagline, location_label "locationLabel",
           public_phone "publicPhone", public_whatsapp "publicWhatsapp", public_instagram "publicInstagram",
           cover_asset_id "coverAssetId", cover_url "coverUrl", version::int version
      from business.businesses where id=${actor.businessId}`);
  if (!business) throw new DomainError("NOT_FOUND", "Business not found", 404);
  let coverUrl: string | null = null;
  const coverAssetId = business.coverAssetId as string | null;
  if (coverAssetId) {
    const [cover] = await rows<{ derivedKey: string }>(sql`
      select derived_key "derivedKey" from media.assets where business_id=${actor.businessId} and id=${coverAssetId} and status='READY'`);
    if (cover?.derivedKey) {
      const signed = await supabaseAdmin.storage.from("media").createSignedUrl(cover.derivedKey, MEDIA_PUBLIC_URL_TTL_SECONDS);
      coverUrl = signed.data?.signedUrl ?? null;
    }
  }
  return { ...business, coverUrl: coverUrl ?? (business.coverUrl as string | null) };
}

export async function publicPortfolio(businessId: string) {
  const [business] = await rows<{ id: string; status: string }>(sql`select id,status::text status from business.businesses where id=${businessId}`);
  if (!business || business.status !== "ACTIVE") throw new DomainError("BUSINESS_NOT_FOUND", "Business not found", 404);
  const items = await rows<{
    workId: string; staffMemberId: string; professionalName: string; title: string; altText: string;
    width: number; height: number; derivedKey: string; sortOrder: number;
  }>(sql`
    select w.id "workId", w.staff_member_id "staffMemberId",
           concat_ws(' ', p.first_name, p.last_name) "professionalName",
           w.title, w.alt_text "altText", a.derived_width width, a.derived_height height,
           a.derived_key "derivedKey", w.sort_order "sortOrder"
      from portfolio.work_items w
      join media.assets a on a.business_id=w.business_id and a.id=w.asset_id
      join team.staff_members sm on sm.business_id=w.business_id and sm.id=w.staff_member_id
      join iam.persons p on p.id=sm.person_id
     where w.business_id=${businessId} and w.published and a.status='READY'
     order by w.staff_member_id, w.sort_order, w.id`);
  const urls = await signPublicDerivatives(items.map((item) => item.derivedKey));
  const signed = items.flatMap((item) => {
    const url = urls.get(item.derivedKey);
    return url ? [{
      workId: item.workId, staffMemberId: item.staffMemberId, professionalName: item.professionalName,
      title: item.title, altText: item.altText, width: item.width, height: item.height,
      url,
    }] : [];
  });
  return { items: signed, ttlSeconds: MEDIA_PUBLIC_URL_TTL_SECONDS };
}

/** Portfolio legible por el actor: negocio completo con media.manage; lo propio con media.self.manage. */
export async function listPortfolio(actor: Actor, staffMemberId?: string) {
  const manage = actor.capabilities.has("media.manage");
  const self = actor.capabilities.has("media.self.manage");
  if (!manage && !self) throw new DomainError("FORBIDDEN", "Missing capability: media.manage", 403);
  if (!manage && self && staffMemberId && staffMemberId !== actor.staffMemberId) {
    throw new DomainError("FORBIDDEN", "Sólo podés consultar tu propio contenido", 403);
  }
  const scope = manage ? (staffMemberId ? sql`and w.staff_member_id=${staffMemberId}` : sql``)
    : sql`and w.staff_member_id=${actor.staffMemberId}`;
  return rows(sql`
    select w.id, w.staff_member_id "staffMemberId", w.asset_id "assetId", w.service_id "serviceId",
           w.title, w.alt_text "altText", w.sort_order "sortOrder", w.published, w.revision::int revision,
           a.mime_type "mimeType", a.width, a.height, a.bytes::int bytes, a.status::text "assetStatus"
      from portfolio.work_items w
      join media.assets a on a.business_id=w.business_id and a.id=w.asset_id
     where w.business_id=${actor.businessId} ${scope}
     order by w.staff_member_id, w.sort_order, w.id`);
}
