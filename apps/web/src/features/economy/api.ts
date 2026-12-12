import { api } from "@/lib/api/client";

const operationId = () => crypto.randomUUID();

export type AgreementVersion = {
  id: string; modality: string; commissionBase: string | null; bps: number | null;
  fixedAmountMinor: number | null; rentAmountMinor: number | null;
  validFrom: string; validTo: string; termsHash: string; status: string;
};
export type Estimate = {
  sourceFingerprint: string;
  agreementVersionId: string | null; termsHash: string | null;
  lines: Array<{ sourceType: string; sourceId: string; component: string; amountMinor: string; versionNote: string }>;
} & ({ state: "NOT_CONFIGURED"; payableMinor: null; receivableMinor: null }
  | { state: "OPEN_ESTIMATE"; payableMinor: string; receivableMinor: string });
export type Settlement = {
  id: string; periodStart: string; periodEnd: string; status: string;
  payableMinor: string; receivableMinor: string; closedAt: string;
  snapshot?: {
    terms?: { agreementVersionId?: string; versions?: Array<{ id: string; termsHash: string }> };
    sources?: Array<{ sourceType: string; sourceId: string; component: string; amountMinor: string;
      basis?: { baseMinor: string } }>;
  };
};

export type OwnEconomy = {
  staffMemberId: string;
  agreements: Array<Pick<AgreementVersion, "id" | "bps" | "fixedAmountMinor" | "rentAmountMinor"> & {
    modality: "COMMISSION" | "FIXED" | "CHAIR_RENT" | "MIXED";
  }>;
  estimates: Array<Pick<Settlement, "id" | "periodStart" | "periodEnd"> & Pick<Estimate, "state" | "payableMinor" | "receivableMinor">>;
  settlements: Settlement[];
  obligations: Array<{ id: string; kind: "PAYABLE" | "RECEIVABLE"; amountMinor: string | null; status: "OPEN" | "PARTIAL" | "SETTLED" | "CANCELLED"; paidMinor: string }>;
  adjustments: Array<{ id: string; amountMinor: string; reason: string; createdAt: string }>;
};

export const economyApi = {
  agreements: async (staffMemberId: string) => (await api<{ data: AgreementVersion[] }>(`/v1/economy/agreements/${staffMemberId}`)).data,
  createVersion: async (input: Record<string, unknown>) =>
    (await api<{ data: { id: string; version: number } }>("/v1/economy/agreements/versions", { method: "POST", body: JSON.stringify(input), operationId: operationId() })).data,
  estimate: async (staffMemberId: string, from: string, to: string) =>
    (await api<{ data: Estimate }>(`/v1/economy/estimate?${new URLSearchParams({ staffMemberId, from, to })}`)).data,
  close: async (input: Record<string, unknown>) =>
    (await api<{ data: Settlement }>("/v1/economy/settlements/close", { method: "POST", body: JSON.stringify(input), operationId: operationId() })).data,
  history: async (staffMemberId: string) =>
    (await api<{ data: { settlements: Settlement[]; adjustments: Array<{ id: string; amountMinor: string; reason: string; createdAt: string }> } }>(`/v1/economy/settlements/${staffMemberId}/history`)).data,
  adjust: async (input: Record<string, unknown>) =>
    (await api<{ data: { adjustmentId: string } }>("/v1/economy/settlements/adjust", { method: "POST", body: JSON.stringify(input), operationId: operationId() })).data,
  staff: async () => {
    const items = await api<Array<{ id: string; firstName: string; lastName: string; roles: string[] }>>("/v1/staff?status=CURRENT");
    return items.filter((item) => item.roles.includes("BARBER") || item.roles.includes("OWNER"));
  },
  self: async (from: string, to: string, signal?: AbortSignal) =>
    (await api<{ data: OwnEconomy }>(`/v1/economy/me?${new URLSearchParams({ from, to })}`, { signal })).data
};

export function formatARS(minor: string | number): string {
  const amount = BigInt(minor);
  const hundred = BigInt(100);
  const zero = BigInt(0);
  const whole = amount / hundred;
  const fraction = ((amount < zero ? -amount : amount) % hundred).toString().padStart(2, "0");
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" })
    .formatToParts(whole === zero && amount < zero ? -0 : whole)
    .map((part) => part.type === "fraction" ? fraction : part.value).join("");
}
