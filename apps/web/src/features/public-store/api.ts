import { commercialPath } from "@/lib/commercial-routes";
import { ApiError } from "@/lib/api/client";

const base = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";

export type PublicWork = { workId: string; staffMemberId: string; professionalName: string; title: string; altText: string; width: number; height: number; url: string };
export type PublicService = {
  id: string; name: string; priceMinor: number; durationMinutes: number; conditions: string | null;
};
export type PublicProfessional = {
  id: string;
  name: string;
  serviceIds?: string[];
  publicTitle?: string | null;
  bio?: string | null;
  photoUrl?: string | null;
  workUrl?: string | null;
  workLabel?: string | null;
};
export type PublicBusiness = {
  id: string;
  name: string;
  tagline?: string | null;
  coverUrl?: string | null;
  location?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
};
export type BookingWindow = { timezone: string; firstDate: string; lastDate: string };
export type Slot = { start: string; end: string; occupiedMinutes: number; visibleMinutes: number };
export type Preference = { type: "ANY" } | { type: "SPECIFIC"; staffMemberId: string };
export type Quote = { quote: string; summary: { commercialTotalMinor: number; currency: string } };
export type GuestOperation = { id: string; intentId: string; proof: string };
export type GuestResult = { reservationId: string };
type Contact = { name: string; phone: string; email: string };

export function businessHref(path: string, _businessId: string, selection?: Record<string, string>) {
  const query = new URLSearchParams(selection);
  path = commercialPath(path);
  return query.size ? `${path}?${query}` : path;
}

export function clientBusinessId(value: unknown) {
  return typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value) ? value : "";
}

export function localClock(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("es-AR", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value));
}

export function formatPrice(minor: number, currency = "ARS") {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(minor / 100);
}

export const reservationStatusLabel = {
  CONFIRMED: "Confirmada",
  CANCELLED: "Cancelada",
  NO_SHOW: "Marcada como ausente",
} as const;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}/v1/public/${path}`, { cache: "no-store", ...init });
  const body = await response.json().catch(() => undefined);
  if (!response.ok || !body) {
    throw new ApiError(body?.error?.code ?? "REQUEST_FAILED", body?.error?.message ?? "No se pudo completar la consulta.", response.status, body?.error?.details);
  }
  return body as T;
}

function post(body: unknown, headers?: Record<string, string>): RequestInit {
  return { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) };
}

function path(businessId: string, suffix: string) {
  return `businesses/${encodeURIComponent(businessId)}/${suffix}`;
}

export const publicStore = {
  businesses: (signal?: AbortSignal) => request<{ businesses: PublicBusiness[] }>("booking-businesses", { signal }),
  services: (id: string, signal?: AbortSignal) => request<{ services: PublicService[]; bookingWindow?: BookingWindow | null }>(path(id, "catalog/services"), { signal }),
  portfolio: (id: string) => request<{ items: PublicWork[]; ttlSeconds: number }>(path(id, "portfolio")),
  professionals: (id: string, signal?: AbortSignal) => request<{ professionals: PublicProfessional[] }>(path(id, "catalog/professionals"), { signal }),
  availability: (id: string, serviceIds: string[], professionalPreference: Preference, date: string, signal: AbortSignal, throughDate = date) =>
    request<{ business: { timezone: string }; days: { date: string; slots: Slot[] }[] }>(
      path(id, "availability/search"),
      { ...post({ serviceIds, professionalPreference, fromDate: date, throughDate }), signal },
    ),
  quote: (id: string, serviceIds: string[], professionalPreference: Preference, localDate: string, visibleStart: string) =>
    request<Quote>(path(id, "booking-quotes"), post({ serviceIds, professionalPreference, localDate, visibleStart })),
  confirmGuest: (id: string, quote: string, operation: GuestOperation, contact: Contact) =>
    request<GuestResult>(path(id, "reservations"), post({
      quote, intentId: operation.intentId, intentProof: operation.proof,
      contact: { ...contact, email: contact.email.trim() || undefined }, acceptTerms: true,
    }, { "x-operation-id": operation.id })),
  recoverGuest: (id: string, operation: GuestOperation) =>
    request<{ result?: GuestResult; guestToken?: string }>(path(id, `booking-operations/${operation.id}`), { headers: { "x-intent-proof": operation.proof } }),
  recoverGuestAccess: (id: string, operationId: string, proof: string) =>
    request<{ result: { reservationId: string }; guestToken: string }>(path(id, `booking-operations/${operationId}`), { headers: { "x-intent-proof": proof } }),
};
