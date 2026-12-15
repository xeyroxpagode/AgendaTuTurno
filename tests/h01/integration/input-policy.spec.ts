import { beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { buildApp } from "../../../apps/api/src/app.js";
import { runtime } from "../../../apps/api/src/lib/runtime.js";
import { allowRequest, resetRateLimits } from "../../../apps/api/src/lib/rate-limit.js";
import { assertYoungKingzLocalDatabase } from "@youngkingz/config";

/**
 * TP08 · CL12 · PRO-15 / PRO-16 / PRO-24
 * Límites y validación de entrada con tráfico local mínimo y controlado.
 */

beforeAll(() => {
  assertYoungKingzLocalDatabase(process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:55322/postgres");
});

describe("política de entrada y abuso (TP08)", () => {
  it("CORS autoriza el origen configurado y rechaza los demás; una respuesta con credencial no se almacena", async () => {
    const app = await buildApp();
    try {
      const allowed = runtime.corsAllowlist[0]!;
      const options = { "access-control-request-method": "POST", "access-control-request-headers": "authorization,x-operation-id" };
      const accepted = await app.inject({ method: "OPTIONS", url: "/v1/public/orders", headers: { ...options, origin: allowed } });
      expect(accepted.statusCode).toBe(204);
      expect(accepted.headers["access-control-allow-origin"]).toBe(allowed);
      const denied = await app.inject({ method: "OPTIONS", url: "/v1/public/orders", headers: { ...options, origin: "https://fuera-del-sitio.invalid" } });
      expect(denied.statusCode).toBe(403);
      expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
      const response = await app.inject({ url: "/health", headers: { authorization: "Bearer fixture" } });
      expect(response.statusCode).toBe(200);
      expect(response.headers["cache-control"]).toBe("no-store");
    } finally { await app.close(); }
  });
  it("las respuestas HTTP inesperadas no exponen detalles de infraestructura", async () => {
    const app = await buildApp();
    const marker = "fixture-interno-que-no-debe-salir";
    app.get("/qa-error/infraestructura", () => { throw Object.assign(new Error(marker), { statusCode: 503, code: "XX000" }); });
    app.get("/qa-error/entrada", () => { throw Object.assign(new Error(marker), { statusCode: 422 }); });
    try {
      const failure = await app.inject({ url: "/qa-error/infraestructura" });
      expect(failure.statusCode).toBe(500);
      expect(failure.headers["cache-control"]).toBe("no-store");
      expect(failure.body).not.toContain(marker);
      expect(failure.json().error.code).toBe("INTERNAL_ERROR");
      const invalid = await app.inject({ url: "/qa-error/entrada" });
      expect(invalid.statusCode).toBe(422);
      expect(invalid.body).not.toContain(marker);
      expect(invalid.json().error.code).toBe("REQUEST_ERROR");
    } finally { await app.close(); }
  });
  it("bucket por ventana: permite hasta el límite y rechaza el excedente; expira por tiempo", () => {
    resetRateLimits("spec:");
    const now = 1_000_000;
    for (let i = 0; i < 3; i += 1) expect(allowRequest("spec:bucket", 3, 1_000, now)).toBe(true);
    expect(allowRequest("spec:bucket", 3, 1_000, now)).toBe(false);
    // Otra ventana reinicia el contador.
    expect(allowRequest("spec:bucket", 3, 1_000, now + 1_001)).toBe(true);
    resetRateLimits("spec:");
  });

  it("acota la tabla de buckets sin reiniciar límites vigentes y recupera lugar al vencer", () => {
    resetRateLimits();
    const now = 1_000_000;
    try {
      for (let i = 0; i < 10_000; i++) {
        expect(allowRequest(`cap:${i}`, 2, 1_000, now)).toBe(true);
      }
      expect(allowRequest("cap:new", 2, 1_000, now)).toBe(false);
      expect(allowRequest("cap:0", 2, 1_000, now)).toBe(true);
      expect(allowRequest("cap:0", 2, 1_000, now)).toBe(false);
      expect(allowRequest("cap:new", 2, 1_000, now + 1_000)).toBe(true);
    } finally {
      resetRateLimits();
    }
  });

  it("password-recovery: 10 intentos por ventana y luego 429 neutro; la cuenta no se enumera", async () => {
    const app = await buildApp();
    try {
      resetRateLimits("password-recovery:");
      const email = `unknown-${randomUUID()}@example.test`;
      for (let i = 0; i < 10; i += 1) {
        const response = await app.inject({ method: "POST", url: "/v1/iam/password-recovery", payload: { email } });
        expect(response.statusCode, `intento ${i + 1}`).toBe(200);
        expect(response.json()).toEqual({ accepted: true, message: "If the account exists, recovery instructions will be sent." });
      }
      const limited = await app.inject({ method: "POST", url: "/v1/iam/password-recovery", payload: { email } });
      expect(limited.statusCode).toBe(429);
      expect(limited.json()).toMatchObject({ error: { code: "RATE_LIMITED" } });
    } finally {
      resetRateLimits("password-recovery:");
      await app.close();
    }
  });

  it("payload inválido ⇒ 400 VALIDATION_ERROR sin efectos", async () => {
    const app = await buildApp();
    try {
      const response = await app.inject({ method: "POST", url: "/v1/iam/password-recovery", payload: { email: "not-an-email" } });
      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ error: { code: "VALIDATION_ERROR" } });
    } finally { await app.close(); }
  });

  it("cuerpo por encima de 1 MiB ⇒ 413 controlado, nunca 500", async () => {
    const app = await buildApp();
    try {
      const oversized = "x".repeat(1_100_000);
      const response = await app.inject({
        method: "POST", url: "/v1/iam/password-recovery",
        headers: { "content-type": "application/json" },
        payload: JSON.stringify({ email: "a@b.test", padding: oversized }),
      });
      expect(response.statusCode).toBe(413);
    } finally { await app.close(); }
  });

  it("búsqueda pública de disponibilidad responde bajo el límite y valida el body", async () => {
    const app = await buildApp();
    try {
      const invalid = await app.inject({
        method: "POST", url: `/v1/public/businesses/${randomUUID()}/availability/search`,
        payload: { nonsense: true },
      });
      expect(invalid.statusCode).toBe(400);
    } finally { await app.close(); }
  });
});
