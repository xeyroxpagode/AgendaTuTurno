import { describe, expect, it } from "vitest";
import { clientAccountReturnTo, safeReturnTo } from "../../../apps/web/src/lib/return-to";

const STAFF_FALLBACK = "/inicio-equipo";
const CLIENT_FALLBACK = "/cliente/mis-cosas";

describe("returnTo canónico (REV-S06.03 / PRO-14)", () => {
  it("reanuda la sección privada con su barbería y descarta parámetros ajenos", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(clientAccountReturnTo(`/cliente/cuenta?businessId=${id}&token=private#anchor`)).toBe(`/cliente/cuenta?businessId=${id}`);
    expect(clientAccountReturnTo("/cliente/mis-reservas?businessId=invalid")).toBe("/cliente/mis-reservas");
    for (const value of ["/cliente/ingresar", "/cliente/seguridad/verificar", "/agenda", "//example.com/cliente/cuenta"]) {
      expect(clientAccountReturnTo(value)).toBe("");
    }
  });
  it("acepta rutas internas de la misma audiencia", () => {
    expect(safeReturnTo("/agenda?from=2026-12-12", "STAFF", STAFF_FALLBACK)).toBe("/agenda?from=2026-12-12");
    expect(safeReturnTo("/team/123", "STAFF", STAFF_FALLBACK)).toBe("/team/123");
    expect(safeReturnTo("/cliente/mis-cosas", "CLIENT", CLIENT_FALLBACK)).toBe("/cliente/mis-cosas");
    expect(safeReturnTo("/reservar?businessId=x", "CLIENT", CLIENT_FALLBACK)).toBe("/reservar?businessId=x");
  });

  it("rechaza URLs externas y protocol-relative", () => {
    for (const value of ["https://evil.example", "//evil.example", "http://localhost:3100/agenda", "javascript:alert(1)", "data:text/html,x"]) {
      expect(safeReturnTo(value, "STAFF", STAFF_FALLBACK), value).toBe(STAFF_FALLBACK);
      expect(safeReturnTo(value, "CLIENT", CLIENT_FALLBACK), value).toBe(CLIENT_FALLBACK);
    }
  });

  it("rechaza separadores escapados, doble encoding y backslashes", () => {
    for (const value of ["/%2F%2Fevil.example", "/%5Cevil", "/%252F%252Fevil", "\\\\evil.example", "/a\\b", "/\u0000x"]) {
      expect(safeReturnTo(value, "STAFF", STAFF_FALLBACK), value).toBe(STAFF_FALLBACK);
    }
  });

  it("rechaza traversal y segmentos no canónicos", () => {
    for (const value of ["/agenda/../cliente/mis-cosas", "/./team", "/a/..", "/.."]) {
      expect(safeReturnTo(value, "STAFF", STAFF_FALLBACK), value).toBe(STAFF_FALLBACK);
    }
  });

  it("no cruza audiencia: Client no vuelve a Staff y Staff no vuelve al comercio", () => {
    expect(safeReturnTo("/agenda", "CLIENT", CLIENT_FALLBACK)).toBe(CLIENT_FALLBACK);
    expect(safeReturnTo("/team", "CLIENT", CLIENT_FALLBACK)).toBe(CLIENT_FALLBACK);
    expect(safeReturnTo("/", "STAFF", STAFF_FALLBACK)).toBe(STAFF_FALLBACK);
    expect(safeReturnTo("/reservar", "STAFF", STAFF_FALLBACK)).toBe(STAFF_FALLBACK);
  });

  it("Staff puede volver a su entrada directa /inicio-equipo", () => {
    expect(safeReturnTo("/inicio-equipo", "STAFF", STAFF_FALLBACK)).toBe("/inicio-equipo");
  });

  it("rechaza valores largos, vacíos y no-string", () => {
    expect(safeReturnTo("/" + "a".repeat(3000), "STAFF", STAFF_FALLBACK)).toBe(STAFF_FALLBACK);
    expect(safeReturnTo("", "STAFF", STAFF_FALLBACK)).toBe(STAFF_FALLBACK);
    expect(safeReturnTo(null, "STAFF", STAFF_FALLBACK)).toBe(STAFF_FALLBACK);
    expect(safeReturnTo(undefined, "CLIENT", CLIENT_FALLBACK)).toBe(CLIENT_FALLBACK);
  });
});
