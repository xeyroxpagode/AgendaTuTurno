import { api } from "@/lib/api/client";
import type { CheckoutSnapshot, CreateCheckoutInput } from "@youngkingz/contracts/checkout";
import { MAX_AMOUNT_MINOR } from "@youngkingz/contracts/money";

/**
 * H05 · cliente API de las superficies Owner/Receptionist.
 *
 * TODA escritura envía `x-operation-id`. El identificador se genera en el
 * cliente y se conserva ante reintentos y recargas (S33): nunca se crea un
 * segundo cobro por refrescar la pantalla.
 */
export type H05Result<T> = { data: T; replayed: boolean };

export type CashSnapshot = {
  cashSessionId: string; cashboxId: string; status: "OPEN" | "CLOSED";
  openedAt: string; openingAmountMinor: number; expectedAmountMinor: number;
  countedAmountMinor: number | null; differenceMinor: number | null;
  closedAt: string | null; reason: string | null; revision: number;
  movements: Array<{ id: string; type: string; amountMinor: number; reason: string; createdAt: string }>;
};

export type SaleView = {
  id: string; status: string; source: string; totalMinor: number; settledMinor: number;
  attendanceId?: string | null;
  attendanceName?: string | null;
  balance: "PENDING" | "PARTIAL" | "SETTLED"; revision: number;
  createdAt: string; lines: Array<{ name: string; kind: string; quantity: number; unitPriceMinor: number; lineTotalMinor: number }>;
};

export type CheckoutView = Omit<CheckoutSnapshot, "businessId" | "cashSessionId" | "balance">;

export type MoneyView = {
  id: string; operationId: string; status: string; kind: string; amountMinor: number;
  confirmedMinor: number; availableMinor: number; refundedMinor: number;
  components: Array<{ id: string; method: string; outcome: string; amountMinor: number; changeMinor: number; refundOfComponentId?: string | null }>;
  allocations: Array<{ id: string; targetType: string; targetId: string; amountMinor: number }>;
  createdAt: string;
};

export type ObligationView = {
  id: string; kind: "PAYABLE" | "RECEIVABLE"; title: string; counterpartyName: string;
  amountMinor: number | null; amountState: string; balanceMinor: number | null;
  status: string; settledMinor: number; dueDate: string | null; revision: number;
};

type ObligationDetails = ObligationView & {
  note: string | null;
  payments: Array<{ id: string; amountMinor: number; createdAt: string }>;
};

export type CorrectionView = {
  id: string; type: string; targetType: string; targetId: string; status: string;
  reason: string; before: unknown; after: unknown; createdAt: string;
};

export type AttemptView = {
  operationId: string; status: string; responseStatus: number | null;
  responseBody: unknown; errorCode: string | null; completedAt: string | null;
};

type FinanceCursor = { before?: string; beforeId?: string };
function queryString(query: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value));
  return params.size ? `?${params}` : "";
}
export async function readFinancePages<T>(load: (cursor: FinanceCursor) => Promise<T[]>, cursorOf: (item: T) => { before: string; beforeId: string }): Promise<T[]> {
  const items: T[] = [];
  let cursor: FinanceCursor = {};
  while (true) {
    const page = await load(cursor); items.push(...page);
    if (page.length < 100) return items;
    const next = cursorOf(page[page.length - 1]!);
    if (next.before === cursor.before && next.beforeId === cursor.beforeId) throw Error("La lectura no pudo avanzar de página.");
    cursor = next;
  }
}

export const financeApi = {
  cashSessions: (query: FinanceCursor & { status?: "OPEN" | "CLOSED" | "ALL"; limit?: number } = {}, signal?: AbortSignal) => api<Array<Omit<CashSnapshot, "movements" | "reason"> & { cashboxName: string; currentExpectedMinor: number }>>(`/v1/cash/sessions${queryString(query)}`, signal ? { signal } : undefined),
  cashSnapshot: (id: string) => api<CashSnapshot>(`/v1/cash/sessions/${id}/snapshot`),
  openCash: (body: unknown, operationId: string) =>
    api<H05Result<CashSnapshot>>("/v1/cash/sessions", { method: "POST", body: JSON.stringify(body), operationId }),
  closeCash: (id: string, body: unknown, operationId: string) =>
    api<H05Result<CashSnapshot>>(`/v1/cash/sessions/${id}/close`, { method: "PATCH", body: JSON.stringify(body), operationId }),
  cashMovement: (body: unknown, operationId: string) =>
    api<H05Result<CashSnapshot>>("/v1/cash/movements", { method: "POST", body: JSON.stringify(body), operationId }),

  sales: (query: FinanceCursor & { status?: string; balance?: string; attendanceId?: string; queue?: "COLLECTION" } = {}, signal?: AbortSignal) => api<Array<SaleView & { settledMinor: number }>>(`/v1/sales${queryString({ limit: 100, ...query })}`, signal ? { signal } : undefined),
  sale: (id: string) => api<SaleView>(`/v1/sales/${id}`),
  createSale: (body: unknown, operationId: string) =>
    api<H05Result<SaleView>>("/v1/sales", { method: "POST", body: JSON.stringify(body), operationId }),
  confirmSale: (id: string, body: unknown, operationId: string) =>
    api<H05Result<SaleView>>(`/v1/sales/${id}/confirm`, { method: "POST", body: JSON.stringify(body), operationId }),
  cancelSale: (id: string, body: unknown, operationId: string) =>
    api<H05Result<SaleView>>(`/v1/sales/${id}/cancel`, { method: "POST", body: JSON.stringify(body), operationId }),

  checkouts: (query: FinanceCursor & { status?: string; saleId?: string; queue?: "FOLLOW_UP" } = {}, signal?: AbortSignal) => api<CheckoutView[]>(`/v1/checkout${queryString({ limit: 100, ...query })}`, signal ? { signal } : undefined),
  checkout: (body: CreateCheckoutInput, operationId: string) =>
    api<H05Result<CheckoutSnapshot>>("/v1/checkout", { method: "POST", body: JSON.stringify(body), operationId }),
  resumeCheckout: (id: string, body: unknown, operationId: string) =>
    api<H05Result<CheckoutSnapshot>>(`/v1/checkout/${id}/resume`, { method: "POST", body: JSON.stringify(body), operationId }),
  getCheckout: (id: string) => api<CheckoutSnapshot>(`/v1/checkout/${id}`),

  moneyOperations: () => api<Array<MoneyView>>("/v1/money/operations?limit=100"),
  moneyOperation: (id: string) => api<MoneyView>(`/v1/money/operations/${id}`),
  refund: (id: string, body: unknown, operationId: string) =>
    api<H05Result<MoneyView>>(`/v1/money/operations/${id}/refund`, { method: "POST", body: JSON.stringify(body), operationId }),
  resolve: (id: string, body: unknown, operationId: string) =>
    api<H05Result<MoneyView>>(`/v1/money/operations/${id}/resolve`, { method: "POST", body: JSON.stringify(body), operationId }),

  obligations: (kind: ObligationView["kind"] | "ALL" = "ALL") => api<ObligationView[]>(`/v1/obligations?limit=100&kind=${kind}`),
  obligation: (id: string) => api<ObligationDetails>(`/v1/obligations/${id}`),
  createObligation: (body: unknown, operationId: string) =>
    api<H05Result<ObligationView>>("/v1/obligations", { method: "POST", body: JSON.stringify(body), operationId }),
  payObligation: (id: string, body: unknown, operationId: string) =>
    api<H05Result<ObligationView>>(`/v1/obligations/${id}/pay`, { method: "POST", body: JSON.stringify(body), operationId }),
  settleObligation: (id: string, body: unknown, operationId: string) =>
    api<H05Result<ObligationView>>(`/v1/obligations/${id}/settle`, { method: "POST", body: JSON.stringify(body), operationId }),

  corrections: () => api<CorrectionView[]>("/v1/corrections?limit=100"),
  createCorrection: (body: unknown, operationId: string) =>
    api<H05Result<{ correctionId: string }>>("/v1/corrections", { method: "POST", body: JSON.stringify(body), operationId }),

  operationStatus: (id: string) => api<AttemptView>(`/v1/operations/${id}`),
  inventory: () => api<{ items: Array<{ sku: string; name: string; priceMinor: number | null; sellable: number }>; locations: Array<{ id: string; name: string }> }>("/v1/inventory")
};

/** Genera un operation_id v4 estable y lo conserva en sessionStorage. */
export function stableOperationId(key: string): string {
  if (typeof window === "undefined") return crypto.randomUUID();
  const storageKey = `yk-h05-op:${key}`;
  const existing = storedOperationId(key);
  if (existing) return existing;
  const fresh = crypto.randomUUID();
  window.sessionStorage.setItem(storageKey, fresh);
  return fresh;
}

export function storedOperationId(key: string): string | null {
  return typeof window === "undefined" ? null : window.sessionStorage.getItem(`yk-h05-op:${key}`);
}

export function releaseCheckoutAttempt(scope: string, operationId: string): void {
  const storage = window.sessionStorage;
  const prefix = `yk-h05-op:${scope}:checkout:`;
  const durablePrefix = `ykz-c02-operation:${scope}:checkout:`;
  for (let index = storage.length - 1; index >= 0; index -= 1) {
    const key = storage.key(index);
    if (key?.startsWith(prefix) && storage.getItem(key) === operationId) {
      storage.removeItem(key);
    } else if (key?.startsWith(durablePrefix)) {
      try { if ((JSON.parse(storage.getItem(key) ?? "null") as { id?: string } | null)?.id === operationId) storage.removeItem(key); }
      catch { /* No descartar un intento que no pudo identificarse. */ }
    }
  }
}

/** Descarta el operation_id tras un éxito verificado para no reutilizarlo. */
export function releaseOperationId(key: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(`yk-h05-op:${key}`);
}

export function formatARS(minor: number | null | undefined): string {
  if (minor === null || minor === undefined) return "—";
  const sign = minor < 0 ? "-" : "";
  const absolute = Math.abs(minor);
  return `${sign}$${Math.floor(absolute / 100).toLocaleString("es-AR")},${String(absolute % 100).padStart(2, "0")}`;
}

export function parseARS(value: string): number | null {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(/[.,]/);
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(minor) && minor <= MAX_AMOUNT_MINOR ? minor : null;
}
