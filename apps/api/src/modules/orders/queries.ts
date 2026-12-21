/**
 * H06 · Consultas con scope. Defense-in-depth: TODA query lleva
 * `WHERE business_id = ...`; RLS no tiene policies y NO es la mitigación
 * primaria (C01 §6.7). El catálogo público expone sólo datos publicables:
 * sin stock exacto, ubicación, costos ni compromisos (CAP-06-01).
 */
import { z } from "zod";
import { DomainError, orderQuerySchema, type ClientOrderView, type OrderQuery, type PublicProduct } from "@youngkingz/contracts";
import type { Actor } from "../iam/authorization.js";
import { requireCapability } from "../h05/domain.js";
import { database, supabaseAdmin } from "../../lib/runtime.js";
import type { Tx } from "../system/operations.js";
import { assertOrderAccess, clientOrderView, loadOrder, loadOrderLines, notFound, orderView, verifiedClientProfile, type OrderPrincipal } from "./domain.js";
import { resolveOrderCredential } from "../client-auth/order-credential.js";
import { MEDIA_PUBLIC_URL_TTL_SECONDS, signPublicDerivatives } from "../media/public-urls.js";

/** Lectura consistente sobre una única transacción de postgres.js. */
async function read<T>(handler: (tx: Tx) => Promise<T>): Promise<T> {
  return await database.client.begin(handler) as T;
}

/* ─────────────────────────── catálogo público ──────────────────────── */

/**
 * TP26 · URL pública de la foto del SKU: derivada del asset SKU READY con
 * TTL breve (300 s); si no hay asset, se conserva la imagen legada.
 * Nunca expone original, clave interna, costos ni stock.
 */
async function publicPhoto(derivedKey: string | null, legacyUrl: string | null): Promise<string | null> {
  if (derivedKey) {
    const signed = await supabaseAdmin.storage.from("media").createSignedUrl(derivedKey, MEDIA_PUBLIC_URL_TTL_SECONDS);
    if (signed.data?.signedUrl) return signed.data.signedUrl;
  }
  return legacyUrl;
}

export async function publicCatalog(businessId: string, query: { sku?: string; cursor?: string; limit: number }) {
  const rows = await database.client`
    select products.*
      from business.businesses b
      left join lateral (
        select i.id, i.sku, i.name, i.description, i.category, i.image_url "imageUrl", i.price_minor::int "priceMinor",
               a.derived_key "derivedKey"
          from inventory.items i
          left join media.assets a on a.business_id=i.business_id and a.id=i.image_asset_id and a.status='READY'
         where i.business_id=b.id and i.active and i.published and i.use <> 'INTERNAL'
           and i.price_minor is not null
           and (${query.sku ?? null}::text is null or i.sku = ${query.sku ?? null})
           and (${query.cursor ?? null}::text is null or i.sku > ${query.cursor ?? null})
         order by i.sku limit ${query.limit + 1}
      ) products on true
     where b.id=${businessId} and b.status='ACTIVE'
     order by products.sku`;
  if (!rows.length) throw new DomainError("NOT_FOUND", "Barbería no disponible", 404);
  if (rows[0]?.sku === null) return { items: [], nextCursor: null };
  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;
  const urls = await signPublicDerivatives(page.flatMap((row) => row.derivedKey ? [String(row.derivedKey)] : []));
  const items: PublicProduct[] = page.map((row) => ({
    sku: String(row.sku), name: String(row.name), description: String(row.description ?? ""),
    category: String(row.category ?? ""),
    imageUrl: urls.get(String(row.derivedKey)) ?? (row.imageUrl === null ? null : String(row.imageUrl)),
    priceMinor: Number(row.priceMinor), currency: "ARS", availability: "AVAILABLE", variants: []
  }));
  const parentItems = new Map(page.map((row, index) => [String(row.id), items[index]!]));
  if (parentItems.size) {
    const variants = await database.client`
      select parent_id "parentId", sku, name, price_minor::int "priceMinor"
        from inventory.items
       where business_id = ${businessId} and active and published and use <> 'INTERNAL'
         and price_minor is not null and parent_id = any(${[...parentItems.keys()]}::uuid[])
       order by sku`;
    for (const variant of variants) {
      const parent = parentItems.get(String(variant.parentId));
      parent?.variants.push({ sku: String(variant.sku), name: String(variant.name), priceMinor: Number(variant.priceMinor) });
    }
  }
  return { items, nextCursor: hasMore ? items.at(-1)?.sku ?? null : null };
}

export async function publicProduct(businessId: string, sku: string): Promise<PublicProduct> {
  const [row] = await database.client`
    select i.sku, i.name, i.description, i.category, i.image_url "imageUrl", i.price_minor::int "priceMinor",
           a.derived_key "derivedKey"
      from inventory.items i
      join business.businesses b on b.id=i.business_id and b.status='ACTIVE'
      left join media.assets a on a.business_id=i.business_id and a.id=i.image_asset_id and a.status='READY'
     where i.business_id = ${businessId} and i.sku = ${sku} and i.active and i.published
       and i.use <> 'INTERNAL' and i.price_minor is not null`;
  if (!row) throw new DomainError("ORDER_NOT_FOUND", "Producto no disponible", 404);
  return {
    sku: String(row.sku), name: String(row.name), description: String(row.description ?? ""),
    category: String(row.category ?? ""),
    imageUrl: await publicPhoto(row.derivedKey === null ? null : String(row.derivedKey), row.imageUrl === null ? null : String(row.imageUrl)),
    priceMinor: Number(row.priceMinor), currency: "ARS", availability: "AVAILABLE", variants: []
  };
}

/* ─────────────────────────── bandeja staff ─────────────────────────── */

function decodeCursor(cursor?: string): { createdAt: string; id: string } | null {
  if (!cursor) return null;
  try {
    const decoded = Buffer.from(cursor, "base64url").toString("utf8");
    const [createdAt, id] = decoded.split("|");
    if (!createdAt || !id) return null;
    return { createdAt, id };
  } catch { return null; }
}

export async function staffOrders(actor: Actor, rawQuery: unknown) {
  requireCapability(actor, "orders.read");
  const query = orderQuerySchema.parse(rawQuery);
  const cursor = decodeCursor(query.cursor);
  const rows = await database.client`
    select id, created_at "createdAt"
      from orders.product_orders
     where business_id = ${actor.businessId}
       and (${query.status}::text = 'ALL' or status = ${query.status})
       and (${query.customerKind}::text = 'ALL' or customer_kind = ${query.customerKind})
       and (${query.from ?? null}::timestamptz is null or created_at >= ${query.from ?? null})
       and (${query.to ?? null}::timestamptz is null or created_at <= ${query.to ?? null})
       and (${cursor?.createdAt ?? null}::timestamptz is null
            or (created_at, id) < (${cursor?.createdAt ?? null}::timestamptz, ${cursor?.id ?? null}::uuid))
     order by created_at desc, id desc limit ${query.limit + 1}`;
  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;
  const items = await read(async (tx) => {
    const result = [];
    for (const row of page) result.push(await orderView(tx, actor.businessId, String(row.id)));
    return result;
  });
  const last = page.at(-1);
  return {
    items,
    nextCursor: hasMore && last ? Buffer.from(`${String(last.createdAt)}|${String(last.id)}`).toString("base64url") : null
  };
}

export async function staffOrderDetail(actor: Actor, id: string) {
  requireCapability(actor, "orders.read");
  return await read((tx) => orderView(tx, actor.businessId, id));
}

const orderTimeCursorSchema = z.tuple([z.string().datetime(), z.string().uuid()]);
const orderHistoryQuerySchema = z.object({
  cursor: z.string().max(150).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

export async function orderHistory(actor: Actor, id: string, rawQuery: unknown) {
  requireCapability(actor, "orders.read");
  const { cursor, limit } = orderHistoryQuerySchema.parse(rawQuery);
  const [occurredAt, eventId] = cursor === undefined
    ? [null, null]
    : orderTimeCursorSchema.parse(Buffer.from(cursor, "base64url").toString("utf8").split("|"));
  return await read(async (tx) => {
    await loadOrder(tx, actor.businessId, id);
    const before = occurredAt ? tx`and (occurred_at, id) < (${occurredAt}::timestamptz, ${eventId}::uuid)` : tx``;
    const found = await tx`
      select id, action, to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') "occurredAt"
        from system.audit_events
       where business_id = ${actor.businessId} and resource_type = 'PRODUCT_ORDER' and resource_id = ${id}
         and outcome in ('SUCCEEDED', 'UNKNOWN')
         ${before}
       order by occurred_at desc, id desc limit ${limit + 1}`;
    const items = found.slice(0, limit);
    const last = items.at(-1);
    return {
      items,
      nextCursor: found.length > limit && last
        ? Buffer.from(`${last.occurredAt}|${last.id}`).toString("base64url")
        : null,
    };
  });
}

/* ─────────────────────────── accesos privados ──────────────────────── */

export async function guestOrderTracking(token: string, businessId: string, orderId: string) {
  return await database.client.begin(async (tx) => {
    await resolveOrderCredential(token, businessId, orderId, tx);
    const principal: OrderPrincipal = { kind: "GUEST", businessId, orderId, credentialToken: token };
    await assertOrderAccess(tx, principal, orderId);
    const order = await loadOrder(tx, businessId, orderId);
    return {
      id: order.id, status: order.status, revision: order.revision,
      totalRequestedMinor: order.totalRequestedMinor, totalConfirmedMinor: order.totalConfirmedMinor,
      lines: (await loadOrderLines(tx, businessId, orderId)).map((line) => ({
        sku: line.sku, name: line.nameSnapshot, quantity: line.quantity,
        confirmedQuantity: line.confirmedQuantity
      }))
    };
  });
}

export async function clientOrders(accountId: string, businessId: string, query: OrderQuery) {
  const [createdAt, id] = query.cursor === undefined
    ? [null, null]
    : orderTimeCursorSchema.parse(Buffer.from(query.cursor, "base64url").toString("utf8").split("|"));

  return await read(async (tx) => {
    const clientProfileId = await verifiedClientProfile(tx, businessId, accountId);
    const rows = await tx`
      select id, to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') "createdAt"
        from orders.product_orders
       where business_id = ${businessId} and customer_kind = 'CLIENT' and client_profile_id = ${clientProfileId}
         and (customer_account_id is null or customer_account_id = ${accountId})
         and ${query.customerKind}::text in ('ALL', 'CLIENT')
         and (${query.status}::text = 'ALL' or status = ${query.status})
         and (${query.from ?? null}::timestamptz is null or created_at >= ${query.from ?? null})
         and (${query.to ?? null}::timestamptz is null or created_at <= ${query.to ?? null})
         and (${createdAt}::timestamptz is null or (created_at, id) < (${createdAt}::timestamptz, ${id}::uuid))
       order by orders.product_orders.created_at desc, id desc limit ${query.limit + 1}`;
    const page = rows.slice(0, query.limit);
    const items: ClientOrderView[] = [];
    for (const row of page) items.push(await clientOrderView(tx, businessId, String(row.id)));
    const last = page.at(-1);
    return {
      items,
      nextCursor: rows.length > query.limit && last
        ? Buffer.from(`${last.createdAt}|${last.id}`).toString("base64url")
        : null
    };
  });
}

export async function guestOrderOperationState(token: string, businessId: string, orderId: string, operationId: string) {
  return await read(async (tx) => {
    await resolveOrderCredential(token, businessId, orderId, tx);
    const [row] = await tx`
      select operation_id "operationId", status::text status, response_status "responseStatus",
             error_code "errorCode", completed_at "completedAt",
             case when status = 'SUCCEEDED' then
               jsonb_build_object('id', response_body->'id', 'status', response_body->'status', 'revision', response_body->'revision')
             end "responseBody"
        from system.operation_attempts
       where business_id = ${businessId} and operation_id = ${operationId}
         and command_name = 'order.cancel' and principal_kind = 'GUEST_INTENT'
         and principal_ref = ${orderId} and actor_account_id is null`;
    if (!row) throw notFound();
    return row;
  });
}
