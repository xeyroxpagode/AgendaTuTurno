import { describe, expect, it } from "vitest";
import { originFrom, originHref, resolveReturn, withReturnTo } from "../../../apps/web/src/lib/navigation";
import { classifyRoute } from "../../../apps/web/src/lib/staff-routes";

describe("contrato de navegación raíz/detalle (REV-S06.01/02 · PRO-39)", () => {
  it("clasifica superficies: pública, client, raíz Staff, detalle Staff y desconocida", () => {
    expect(classifyRoute("/")).toBe("PUBLIC");
    expect(classifyRoute("/reservar")).toBe("PUBLIC");
    expect(classifyRoute("/cursos/publicos")).toBe("PUBLIC");
    expect(classifyRoute("/login")).toBe("PUBLIC");
    expect(classifyRoute("/cliente/mis-cosas")).toBe("CLIENT");
    expect(classifyRoute("/agenda")).toBe("STAFF_ROOT");
    expect(classifyRoute("/agenda/turno/1")).toBe("STAFF_DETAIL");
    expect(classifyRoute("/inventario/pedidos")).toBe("STAFF_DETAIL");
    expect(classifyRoute("/ruta-sin-politica")).toBe("UNKNOWN");
  });

  it("el origen se construye tipado y sólo conserva contexto conocido", () => {
    const origin = originFrom("/agenda", "from=2026-12-12&to=2026-12-14&staffMemberId=abc&basura=1");
    expect(origin).toEqual({ path: "/agenda", query: { from: "2026-12-12", to: "2026-12-14", staffMemberId: "abc" } });
    expect(originHref(origin)).toBe("/agenda?from=2026-12-12&to=2026-12-14&staffMemberId=abc");
  });

  it("withReturnTo codifica el origen completo una sola vez", () => {
    const href = withReturnTo("/cobro?view=CAJA", { path: "/finanzas", query: { view: "MOVIMIENTOS" } });
    expect(href).toBe("/cobro?view=CAJA&returnTo=%2Ffinanzas%3Fview%3DMOVIMIENTOS");
  });

  it("resolveReturn respeta audiencia y cae al fallback canónico en deep links", () => {
    const fallback = { path: "/resumen", query: {} };
    expect(resolveReturn("/team", "STAFF", fallback)).toBe("/team");
    expect(resolveReturn("https://evil.example", "STAFF", fallback)).toBe("/resumen");
    expect(resolveReturn("/agenda", "CLIENT", { path: "/cliente/mis-cosas", query: {} })).toBe("/cliente/mis-cosas");
    expect(resolveReturn(null, "STAFF", fallback)).toBe("/resumen");
  });
});
