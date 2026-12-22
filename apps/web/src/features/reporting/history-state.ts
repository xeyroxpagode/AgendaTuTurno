import type { HistoryEntry } from "./api";

// Cash movements are immutable ledger entries without a lifecycle status.
export function historyState({ type, state }: Pick<HistoryEntry, "type" | "state">) {
  return state ?? (type === "CASH_MOVEMENT" ? "Registrado" : null);
}
