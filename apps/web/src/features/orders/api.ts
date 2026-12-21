/**
 * H06 · Cliente HTTP de Orders.
 *
 * CORR-04: este wrapper NO expone `reuseCommitments` ni `sourceReference`.
 * El frontend envía sólo `operationId` v4 y los datos permitidos por el
 * contrato Zod. Reutiliza `formatARS` y `stableOperationId` de H05 sin
 * reescribir el motor financiero.
 */
import { api, ApiError } from "@/lib/api/client";
import { formatARS, stableOperationId, releaseOperationId } from "@/features/finance/api";

export { formatARS };

export type OrderStatus =
  | "REQUESTED" | "CONFIRMED" | "PREPARING" | "READY"
  | "DELIVERED" | "REJECTED" | "CANCELLED";

export type OrderView = {
  id: string;
  businessId: string;
  status: OrderStatus;
  customerKind: "CLIENT" | "GUEST";
  revision: number;
  currency: "ARS";
  totalRequestedMinor: number;
  totalConfirmedMinor: number | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  saleId: string | null;
  checkoutId: string | null;
  lines: Array<{
    id: string; position: number; sku: string; locationId: string | null;
    name: string; quantity: number; unitPriceMinor: number;
    confirmedPriceMinor: number | null; confirmedQuantity: number | null;
  }>;
  createdAt: string;
  updatedAt: string;
};

export type PublicProduct = {
  sku: string; name: string; description: string; category: string;
  imageUrl: string | null; priceMinor: number; currency: "ARS";
  availability: "AVAILABLE";
  variants: Array<{ sku: string; name: string; priceMinor: number }>;
};

export type ClientOrder = Pick<OrderView, "id" | "businessId" | "status" | "revision" | "currency" | "totalRequestedMinor" | "totalConfirmedMinor" | "createdAt" | "updatedAt"> & {
  lines: Array<Pick<OrderView["lines"][number], "sku" | "name" | "quantity" | "unitPriceMinor" | "confirmedPriceMinor" | "confirmedQuantity">>;
};

export type GuestOrder = Pick<ClientOrder, "id" | "status" | "revision" | "totalRequestedMinor" | "totalConfirmedMinor"> & {
  lines: Array<Pick<ClientOrder["lines"][number], "sku" | "name" | "quantity" | "confirmedQuantity">>;
};
export type OrderHistoryEntry = { id: string; action: string; occurredAt: string };

export const orderStatusLabels: Record<OrderStatus, string> = {
  REQUESTED: "Solicitado", CONFIRMED: "Confirmado", PREPARING: "En preparación", READY: "Listo para retirar",
  DELIVERED: "Entregado", REJECTED: "Rechazado", CANCELLED: "Cancelado",
};

type Envelope<T> = { data: T; replayed?: boolean };
export type PublicOrderRequest = { businessId: string; lines: Array<{ sku: string; quantity: number; expectedUnitPriceMinor: number }> };

const publicBase = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";

async function publicFetch<T>(path: string, init: RequestInit & { credential?: string; operationId?: string } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (init.credential) headers.set("x-order-credential", init.credential);
  if (init.operationId) headers.set("x-operation-id", init.operationId);
  const response = await fetch(`${publicBase}${path}`, { ...init, headers, cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(payload.error?.code ?? "REQUEST_FAILED", payload.error?.message ?? "No se pudo completar la operación", response.status, payload.error?.details);
  }
  return payload as T;
}

async function withOperation<T>(key: string, call: (operationId: string) => Promise<Envelope<T>>): Promise<Envelope<T>> {
  const operationId = stableOperationId(key);
  try {
    const result = await call(operationId);
    releaseOperationId(key);
    return result;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 409) releaseOperationId(key);
    throw error;
  }
}

export const ordersApi = {
  /** Catálogo público: sin stock, ubicación ni costos. */
  publicCatalog: (businessId: string, cursor?: string) =>
    publicFetch<Envelope<{ items: PublicProduct[]; nextCursor: string | null }>>(
      `/v1/public/businesses/${encodeURIComponent(businessId)}/products${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`
    ),
  publicProduct: (businessId: string, sku: string) =>
    publicFetch<Envelope<PublicProduct>>(`/v1/public/businesses/${businessId}/products/${encodeURIComponent(sku)}`),

  requestGuest: (input: PublicOrderRequest, operationId: string, proof: string) =>
    publicFetch<Envelope<GuestOrder & { credential?: { token: string } }>>("/v1/public/orders", {
      method: "POST", operationId, headers: { "x-intent-proof": proof }, body: JSON.stringify(input)
    }),
  requestClient: (input: PublicOrderRequest, operationId: string, expectedAuthUserId: string) =>
    api<Envelope<ClientOrder>>("/v1/client/orders", {
      method: "POST", operationId, expectedAuthUserId, body: JSON.stringify(input)
    }),
  requestStaff: (input: { businessId: string; lines: Array<{ sku: string; quantity: number }> }) =>
    withOperation(`order.staff:${input.businessId}:${input.lines.map((l) => l.sku).join(",")}`, (operationId) =>
      api<Envelope<OrderView>>("/v1/orders", { method: "POST", operationId, body: JSON.stringify(input) })
    ),

  trackGuest: (businessId: string, orderId: string, credential: string) =>
    publicFetch<Envelope<GuestOrder>>(
      `/v1/public/orders/${encodeURIComponent(orderId)}?businessId=${encodeURIComponent(businessId)}`, { credential }
    ),
  listClient: (businessId: string, query: { status?: OrderStatus; cursor?: string } = {}) => {
    const parameters = new URLSearchParams({ businessId });
    if (query.status) parameters.set("status", query.status);
    if (query.cursor) parameters.set("cursor", query.cursor);
    return api<Envelope<{ items: ClientOrder[]; nextCursor: string | null }>>(`/v1/client/orders?${parameters}`);
  },
  cancelClient: (businessId: string, orderId: string, expectedRevision: number, reason: string, operationId: string) =>
    api<Envelope<ClientOrder>>(`/v1/orders/${encodeURIComponent(orderId)}/cancel?businessId=${encodeURIComponent(businessId)}`, {
      method: "POST", operationId, body: JSON.stringify({ expectedRevision, reason })
    }),
  /** Cancelación del invitado: la credencial viaja por header privado, nunca en la URL. */
  cancelGuest: (businessId: string, orderId: string, credential: string, expectedRevision: number, reason: string, operationId: string) =>
    publicFetch<Envelope<GuestOrder>>(`/v1/orders/${encodeURIComponent(orderId)}/cancel?businessId=${encodeURIComponent(businessId)}`, {
      method: "POST", operationId, credential, body: JSON.stringify({ expectedRevision, reason })
    }),

  list: (query: { status?: string; limit?: number; cursor?: string } = {}, signal?: AbortSignal) => {
    const params = new URLSearchParams({ status: query.status ?? "ALL", limit: String(query.limit ?? 30) });
    if (query.cursor) params.set("cursor", query.cursor);
    return api<Envelope<{ items: OrderView[]; nextCursor: string | null }>>(`/v1/orders?${params}`, { signal });
  },
  detail: (id: string) => api<Envelope<OrderView>>(`/v1/orders/${id}`),
  history: (id: string, cursor?: string, signal?: AbortSignal) => {
    const search = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
    return api<Envelope<{ items: OrderHistoryEntry[]; nextCursor: string | null }>>(`/v1/orders/${id}/history${search}`, { signal });
  },

  confirm: (id: string, expectedRevision: number) =>
    withOperation(`order.confirm:${id}`, (operationId) =>
      api<Envelope<OrderView>>(`/v1/orders/${id}/confirm`, { method: "POST", operationId, body: JSON.stringify({ expectedRevision }) })
    ),
  prepare: (id: string, expectedRevision: number) =>
    withOperation(`order.prepare:${id}`, (operationId) =>
      api<Envelope<OrderView>>(`/v1/orders/${id}/prepare`, { method: "POST", operationId, body: JSON.stringify({ expectedRevision }) })
    ),
  ready: (id: string, expectedRevision: number, verifiedLines: Array<{ sku: string; quantity: number }>) =>
    withOperation(`order.ready:${id}`, (operationId) =>
      api<Envelope<OrderView>>(`/v1/orders/${id}/ready`, { method: "POST", operationId, body: JSON.stringify({ expectedRevision, verifiedLines }) })
    ),
  deliver: (id: string, input: {
    expectedRevision: number;
    receiver: { kind: "CUSTOMER" | "THIRD_PARTY"; name: string; verificationMethod: "CREDENTIAL" | "DOCUMENT" | "STAFF_VERIFIED" };
    components: Array<{ method: "CASH"; amountMinor: number; outcome: "CONFIRMED" }>;
    cashSessionId: string;
  }) => withOperation(`order.deliver:${id}`, (operationId) =>
    api<Envelope<Record<string, unknown>>>(`/v1/orders/${id}/deliver`, { method: "POST", operationId, body: JSON.stringify(input) })
  ),
  cancel: (id: string, expectedRevision: number, reason: string) =>
    withOperation(`order.cancel:${id}`, (operationId) =>
      api<Envelope<OrderView>>(`/v1/orders/${id}/cancel`, { method: "POST", operationId, body: JSON.stringify({ expectedRevision, reason }) })
    ),
  reject: (id: string, expectedRevision: number, reason: string) =>
    withOperation(`order.reject:${id}`, (operationId) =>
      api<Envelope<OrderView>>(`/v1/orders/${id}/reject`, { method: "POST", operationId, body: JSON.stringify({ expectedRevision, reason }) })
    ),
  reissue: (id: string, reason: string) =>
    withOperation(`order.reissue:${id}`, (operationId) =>
      api<Envelope<{ credentialId: string; credential?: { token: string } }>>(`/v1/orders/${id}/credential/reissue`, {
        method: "POST", operationId, body: JSON.stringify({ reason })
      })
    )
};
