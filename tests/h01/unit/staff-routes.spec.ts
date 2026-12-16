import { describe, expect, it } from "vitest";
import { roleCapabilities } from "@youngkingz/contracts";
import { canOpenStaffRoute, isStaffRoute, matchesRoute, staffRoots } from "../../../apps/web/src/lib/staff-routes";

const OWNER_CAPS: readonly string[] = roleCapabilities.OWNER;
const BARBER_CAPS = ["iam.self.read", "iam.contexts.list", "bookings.self.read", "attendance.read", "inventory.read"];

describe("manifest de rutas Staff (REV-S07.02 / PRO-02)", () => {
  it("deny-by-default: una raíz privada desconocida se deniega para cualquier rol", () => {
    expect(canOpenStaffRoute("/nueva-superficie-privada", "OWNER", OWNER_CAPS)).toBe(false);
    expect(canOpenStaffRoute("/nueva-superficie-privada", "BARBER", BARBER_CAPS)).toBe(false);
  });

  it("cada raíz del universo Staff tiene política explícita (no queda denegada por olvido)", () => {
    for (const root of staffRoots) {
      const ownerCanOpen = canOpenStaffRoute(root, "OWNER", OWNER_CAPS);
      expect(ownerCanOpen, `OWNER debe tener política explícita para ${root}`).toBe(true);
    }
  });

  it("sin capabilities no se abre ninguna raíz Staff", () => {
    for (const root of staffRoots) {
      expect(canOpenStaffRoute(root, "BARBER", []), `${root} sin capabilities`).toBe(false);
    }
  });

  it("Barber self no accede a superficies de negocio (finanzas, equipo, caja)", () => {
    expect(canOpenStaffRoute("/finanzas", "BARBER", BARBER_CAPS)).toBe(false);
    expect(canOpenStaffRoute("/team", "BARBER", BARBER_CAPS)).toBe(false);
    expect(canOpenStaffRoute("/caja", "BARBER", BARBER_CAPS)).toBe(false);
  });

  it("Barber abre sus superficies propias", () => {
    expect(canOpenStaffRoute("/agenda", "BARBER", BARBER_CAPS)).toBe(true);
    expect(canOpenStaffRoute("/historial", "BARBER", BARBER_CAPS)).toBe(true);
    expect(canOpenStaffRoute("/mas", "BARBER", BARBER_CAPS)).toBe(true);
  });

  it("Resumen es exclusivo de Owner aunque otro rol tuviera iam.self.read", () => {
    expect(canOpenStaffRoute("/resumen", "RECEPTIONIST", ["iam.self.read"])).toBe(false);
    expect(canOpenStaffRoute("/resumen", "OWNER", OWNER_CAPS)).toBe(true);
  });

  it("cursos/públicos no es ruta Staff (es comercio público)", () => {
    expect(isStaffRoute("/cursos/publicos")).toBe(false);
    expect(isStaffRoute("/cursos")).toBe(true);
    expect(matchesRoute("/cursos/publicos", "/cursos")).toBe(true);
  });
});
