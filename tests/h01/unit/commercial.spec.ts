import { describe, expect, it } from "vitest";
import { commercialSlug } from "@youngkingz/contracts";
import { commercialPath, internalPath } from "../../../apps/web/src/lib/commercial-routes";

describe("commercial hosts", () => {
  it("accepts only the configured apex or a single DNS label", () => {
    expect(commercialSlug("agendatuturno.qd.je", false)).toBe("");
    expect(commercialSlug("YoungKingZ.agendatuturno.qd.je:443", false)).toBe("youngkingz");
    expect(commercialSlug("uno.localhost:3121", true)).toBe("uno");
    for (const host of ["uno.localhost", "a.b.agendatuturno.qd.je", "uno.agendatuturno.qd.je.example",
      "uno.agendatuturno.qd.je,otro", "otro@uno.agendatuturno.qd.je", "uno-.agendatuturno.qd.je"]) {
      expect(commercialSlug(host, false)).toBeNull();
    }
  });
  it("preserves operational paths through aliases", () => {
    for (const path of ["/staff", "/staff/agenda", "/staff/equipo", "/staff/pedidos", "/staff/team/abc/services"]) {
      expect(commercialPath(internalPath(path),true)).toBe(path);
    }
  });
});
