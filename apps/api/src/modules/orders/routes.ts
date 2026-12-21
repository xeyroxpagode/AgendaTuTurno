/**
 * H06 · API HTTP. Los 18 endpoints de C01 §9.1 se conservan. El body NUNCA
 * incluye `sourceReference`, `reuseCommitments` ni autoridad de entrega:
 * `sourceReference` se deriva en servidor (T-05/CORR-04).
 */
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { clientOrderQuerySchema, DomainError, orderRequestInput } from "@youngkingz/contracts";
import { operationId } from "../system/operations.js";
import { authenticateH05, actorOf } from "../h05/routes.js";
import { resolveProviderIdentity } from "../client-auth/provider.js";
import { resolveClientPrincipal } from "../client-auth/service.js";
import {
  orderRequest, orderConfirm, orderReject, orderCancel, orderPrepare,
  orderReady, orderDeliver, resolveD22Exception, reissueCredential
} from "./commands.js";
import {
  publicCatalog, publicProduct, staffOrders, staffOrderDetail,
  guestOrderTracking, clientOrders, guestOrderOperationState, orderHistory
} from "./queries.js";
import type { OrderPrincipal } from "./domain.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";

const idParam = z.object({ id: z.string().uuid() });
const businessParam = z.object({ businessId: z.string().uuid() });
const productParam = z.object({ sku: z.string().trim().min(1).max(64) });
const operationParam = z.object({ operationId: z.string().uuid() });
const guestQuery = z.object({ businessId: z.string().uuid() });
const cancelQuery = z.object({ businessId: z.string().uuid().optional() }).strict();
const catalogQuery = z.object({
  sku: z.string().max(64).optional(), cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30)
}).strict();

const staffRoute = { preHandler: authenticateH05 };

function credentialOf(request: FastifyRequest): string {
  const value = request.headers["x-order-credential"];
  if (typeof value !== "string" || value.length < 20) {
    throw new DomainError("ORDER_CREDENTIAL_INVALID", "Credencial de pedido requerida", 404);
  }
  return value;
}

/** CLIENT autenticado por el proveedor H03; sin inferencia por teléfono. */
async function clientPrincipal(request: FastifyRequest, businessId: string): Promise<Extract<OrderPrincipal, { kind: "CLIENT" }>> {
  const provider = await resolveProviderIdentity(request);
  const principal = await resolveClientPrincipal(provider);
  return { kind: "CLIENT", accountId: principal.accountId, businessId, session: { ...principal, tokenExpiresAt: provider.expiresAt } };
}

export async function registerOrdersRoutes(app: FastifyInstance): Promise<void> {
  // ── Catálogo público (CAP-06-01): sin stock, ubicación ni compromiso ──
  app.get("/v1/public/businesses/:businessId/products", { schema: { tags: ["orders"], summary: "Catálogo público de productos" } },
    async (request) => {
      const { businessId } = businessParam.parse(request.params);
      return { data: await publicCatalog(businessId, catalogQuery.parse(request.query)) };
    });
  app.get("/v1/public/businesses/:businessId/products/:sku", { schema: { tags: ["orders"], summary: "Detalle público de producto" } },
    async (request) => {
      const { businessId } = businessParam.parse(request.params);
      const { sku } = productParam.parse(request.params);
      return { data: await publicProduct(businessId, sku.toUpperCase()) };
    });

  // ── Solicitudes privadas / asistidas (CAP-06-02) ──
  app.post("/v1/public/orders", { schema: { tags: ["orders"], summary: "Solicitud de pedido como invitado" } },
    async (request, reply) => {
      const input = orderRequestInput.parse(request.body);
      enforceRateLimit(`guest-order:${request.ip}:${input.businessId}`, 20, 60_000);
      const proof = z.string().regex(/^[A-Za-z0-9_-]{43}$/).optional().parse(request.headers["x-intent-proof"]);
      const principal: OrderPrincipal = { kind: "GUEST", businessId: input.businessId, orderId: "", credentialToken: "" };
      reply.header("cache-control", "no-store");
      const result = await orderRequest(principal, request.body, operationId(request.headers), proof);
      return { data: result.data, replayed: result.replayed };
    });
  app.post("/v1/orders", { ...staffRoute, schema: { tags: ["orders"], summary: "Solicitud asistida por Staff" } },
    async (request) => {
      const actor = actorOf(request);
      const principal: OrderPrincipal = { kind: "STAFF", actor };
      const result = await orderRequest(principal, request.body, operationId(request.headers));
      return { data: result.data, replayed: result.replayed };
    });
  /**
   * TP28 · REV-C06.04/05 · Solicitud del CLIENT autenticado.
   * · Principal resuelto en servidor (sesión del proveedor + MFA/estado, nunca el body).
   * · El vínculo ClientProfile se verifica DENTRO de la transacción del comando
   *   (orderRequest → verifiedClientProfile); sin vínculo no se crea CRM.
   * · Replay: se reautoriza el vínculo antes de devolver el resultado guardado.
   * · Una intención = un operationId; el payload queda congelado por el motor.
   */
  app.post("/v1/client/orders", { schema: { tags: ["orders"], summary: "Solicitud de pedido del cliente autenticado" } },
    async (request) => {
      const input = orderRequestInput.parse(request.body);
      enforceRateLimit(`client-order:${request.ip}:${input.businessId}`, 20, 60_000);
      const principal = await clientPrincipal(request, input.businessId);
      // orderRequest reautoriza el vínculo en cada intento (también replay).
      const result = await orderRequest(principal, request.body, operationId(request.headers));
      return { data: result.data, replayed: result.replayed };
    });

  // ── Lecturas con scope ──
  app.get("/v1/orders", { ...staffRoute, schema: { tags: ["orders"], summary: "Bandeja de pedidos" } },
    async (request) => ({ data: await staffOrders(actorOf(request), request.query) }));
  app.get("/v1/orders/:id", { ...staffRoute, schema: { tags: ["orders"], summary: "Detalle de pedido" } },
    async (request) => ({ data: await staffOrderDetail(actorOf(request), idParam.parse(request.params).id) }));
  app.get("/v1/orders/:id/history", { ...staffRoute, schema: { tags: ["orders"], summary: "Historial del pedido" } },
    async (request) => ({ data: await orderHistory(actorOf(request), idParam.parse(request.params).id, request.query) }));
  app.get("/v1/public/orders/:id", { schema: { tags: ["orders"], summary: "Seguimiento invitado por credencial" } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const { businessId } = guestQuery.parse(request.query);
      return { data: await guestOrderTracking(credentialOf(request), businessId, id) };
    });
  app.get("/v1/client/orders", { schema: { tags: ["orders"], summary: "Pedidos vinculados del cliente" } },
    async (request) => {
      const { businessId, ...filters } = clientOrderQuerySchema.parse(request.query);
      const { accountId } = await clientPrincipal(request, businessId);
      return { data: await clientOrders(accountId, businessId, filters) };
    });

  // ── Comandos Staff (CAP-06-03..06) ──
  app.post("/v1/orders/:id/confirm", { ...staffRoute, schema: { tags: ["orders"], summary: "Confirmar pedido (all-or-none)" } },
    async (request) => orderConfirm(actorOf(request), idParam.parse(request.params).id, request.body, operationId(request.headers)));
  app.post("/v1/orders/:id/reject", { ...staffRoute, schema: { tags: ["orders"], summary: "Rechazar pedido" } },
    async (request) => orderReject(actorOf(request), idParam.parse(request.params).id, request.body, operationId(request.headers)));
  app.post("/v1/orders/:id/prepare", { ...staffRoute, schema: { tags: ["orders"], summary: "Iniciar preparación" } },
    async (request) => orderPrepare(actorOf(request), idParam.parse(request.params).id, request.body, operationId(request.headers)));
  app.post("/v1/orders/:id/ready", { ...staffRoute, schema: { tags: ["orders"], summary: "Marcar listo para retiro" } },
    async (request) => orderReady(actorOf(request), idParam.parse(request.params).id, request.body, operationId(request.headers)));
  app.post("/v1/orders/:id/deliver", { ...staffRoute, schema: { tags: ["orders"], summary: "Retiro presencial con hechos reales" } },
    async (request) => orderDeliver(actorOf(request), idParam.parse(request.params).id, request.body, operationId(request.headers)));
  app.post("/v1/orders/:id/exception", { ...staffRoute, schema: { tags: ["orders"], summary: "Excepción D22/Q42 autorizada" } },
    async (request) => resolveD22Exception(actorOf(request), idParam.parse(request.params).id, request.body, operationId(request.headers)));
  app.post("/v1/orders/:id/credential/reissue", { ...staffRoute, schema: { tags: ["orders"], summary: "Reemitir credencial invitado" } },
    async (request) => reissueCredential(actorOf(request), idParam.parse(request.params).id, request.body, operationId(request.headers)));

  // Cancelación: Staff, Cliente vinculado o Invitado por credencial de recurso.
  app.post("/v1/orders/:id/cancel", { schema: { tags: ["orders"], summary: "Cancelar pedido por fase" } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const credential = request.headers["x-order-credential"];
      // `businessId` sólo es obligatorio para invitado/cliente. Staff resuelve
      // su negocio desde el token (G01: la UI Staff no envía query string).
      const { businessId } = cancelQuery.parse(request.query);
      let principal: OrderPrincipal;
      if (typeof credential === "string") {
        if (!businessId) throw new DomainError("ORDER_CREDENTIAL_INVALID", "Credencial de pedido requerida", 404);
        principal = { kind: "GUEST", businessId, orderId: id, credentialToken: credential };
      } else if (request.headers.authorization && businessId) {
        principal = await clientPrincipal(request, businessId);
      } else {
        await authenticateH05(request);
        principal = { kind: "STAFF", actor: actorOf(request) };
      }
      return await orderCancel(principal, id, request.body, operationId(request.headers));
    });

  // ── Recuperación: reutiliza /v1/operations/:id, sin ledger propio ──
  app.get("/v1/public/orders/:id/operations/:operationId", { schema: { tags: ["orders"], summary: "Estado durable invitado" } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const { operationId: opId } = operationParam.parse(request.params);
      const { businessId } = guestQuery.parse(request.query);
      return { data: await guestOrderOperationState(credentialOf(request), businessId, id, opId) };
    });
}
