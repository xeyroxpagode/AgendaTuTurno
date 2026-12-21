import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { DomainError } from "@youngkingz/contracts";
import { authorizationService, type Actor } from "../iam/authorization.js";
import { operationId as opIdFromHeader } from "../system/operations.js";
import { collectMediaGarbage, createUploadIntent, createWorkItem, finalizeAsset, moveWorkItem, reserveAssetIntent, retireAsset, updatePresentation, updateWorkItem } from "./commands.js";
import { currentPresentation, listPortfolio, publicPortfolio } from "./queries.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";

const uuidParam = z.object({ id: z.string().uuid() });

export async function registerMediaRoutes(app: FastifyInstance) {
  async function authenticate(request: FastifyRequest) { request.actor = await authorizationService.authenticate(request); }
  function actor(request: FastifyRequest): Actor { if (!request.actor) throw new DomainError("UNAUTHENTICATED", "Authentication required", 401); return request.actor; }

  /* Reserva de metadata/cuota de un asset (los bytes se suben y confirman en TP23). */
  app.post("/v1/media/assets", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    return reserveAssetIntent(a, request.body, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  /* Intent breve de subida firmada al bucket privado. */
  app.post("/v1/media/assets/:id/upload-intent", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    const { id } = uuidParam.parse(request.params);
    return createUploadIntent(a, id, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  /* Finalize durable: valida bytes reales, sanea EXIF y genera derivada. */
  app.post("/v1/media/assets/:id/finalize", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    const { id } = uuidParam.parse(request.params);
    return finalizeAsset(a, id, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  /* Portfolio propio o del negocio (según capability). */
  app.get("/v1/media/portfolio", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    const query = z.object({ staffMemberId: z.string().uuid().optional() }).parse(request.query);
    return { items: await listPortfolio(a, query.staffMemberId) };
  });

  app.post("/v1/media/portfolio", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    return createWorkItem(a, request.body, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  app.patch("/v1/media/portfolio/:id", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    const { id } = uuidParam.parse(request.params);
    return updateWorkItem(a, id, request.body, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  app.post("/v1/media/portfolio/:id/move", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    const { id } = uuidParam.parse(request.params);
    return moveWorkItem(a, id, request.body, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  /* Retirada de un asset sin referencias vigentes. */
  app.post("/v1/media/assets/:id/retire", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    const { id } = uuidParam.parse(request.params);
    const body = z.object({ expectedRevision: z.number().int().positive() }).strict().parse(request.body);
    return retireAsset(a, id, body.expectedRevision, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  /* GC diferido e idempotente (administración del negocio). */
  app.post("/v1/media/gc", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    return collectMediaGarbage(a, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  /* Presentación comercial (Owner). */
  app.get("/v1/media/presentation", { preHandler: authenticate }, async (request) => currentPresentation(actor(request)));
  app.patch("/v1/media/presentation", { preHandler: authenticate }, async (request) => {
    const a = actor(request);
    return updatePresentation(a, request.body, opIdFromHeader(request.headers as Record<string, unknown>));
  });

  /* Lectura pública del portfolio: sólo publicado + READY, URL firmada breve. */
  app.get("/v1/public/businesses/:businessId/portfolio", async (request) => {
    const { businessId } = z.object({ businessId: z.string().uuid() }).parse(request.params);
    enforceRateLimit(`public-portfolio:${request.ip}:${businessId}`, 120, 60_000);
    return publicPortfolio(businessId);
  });
}
