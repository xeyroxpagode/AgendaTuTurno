import { expect, it } from "vitest";
import { activeCashLabel } from "../../../apps/web/src/features/finance/active-cash";

it("distingue caja cerrada, sesiones abiertas y consulta no disponible", () => {
  expect(activeCashLabel([])).toBe("Caja cerrada");
  expect(activeCashLabel([{}])).toBe("Sesión abierta");
  expect(activeCashLabel([{}, {}])).toBe("2 sesiones abiertas");
  expect(activeCashLabel(null)).toBe("Estado no disponible");
  expect(activeCashLabel(undefined)).toBe("Consultando caja…");
});
