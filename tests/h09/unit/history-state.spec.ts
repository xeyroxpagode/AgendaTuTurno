import { expect, it } from "vitest";
import { historyState } from "../../../apps/web/src/features/reporting/history-state";

it("labels recorded cash entries without assigning a payment status", () => {
  expect(historyState({ type: "CASH_MOVEMENT", state: null })).toBe("Registrado");
  expect(historyState({ type: "CASH_MOVEMENT", state: "UNKNOWN" })).toBe("UNKNOWN");
  expect(historyState({ type: "SALE_CONFIRMED", state: null })).toBeNull();
});
