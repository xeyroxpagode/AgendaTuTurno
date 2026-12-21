export type DraftLine = { sku: string; name: string; priceMinor: number; quantity: number };

/**
 * TP29 · REV-C06.02 · Borrador de cesta AISLADO por negocio Y principal.
 * La clave incluye la identidad (cuenta verificada o sesión invitada de la
 * pestaña): dos cuentas o dos negocios en el mismo navegador nunca comparten
 * cesta ni intento pendiente. Nunca se guarda un secreto en el borrador.
 */
export const maxLines = 50;
export const maxQuantity = 99;

export const draftKey = (businessId: string, principal: string) => `ykz-h06-draft:${businessId}:${principal}`;
export const pendingKey = (businessId: string, principal: string) => `ykz-h06-pending:${businessId}:${principal}`;
export const handoffKey = (businessId: string, principal: string, reservationId: string) => `ykz-h06-handoff:${businessId}:${principal}:${reservationId}`;

/** Identidad invitada estable por pestaña (no secreta, no autoriza nada). */
export function guestPrincipal(): string {
  try {
    const key = "ykz-h06-guest-session";
    let value = sessionStorage.getItem(key);
    if (!value) { value = crypto.randomUUID(); sessionStorage.setItem(key, value); }
    return `guest-${value}`;
  } catch {
    return "guest-no-storage";
  }
}

/** Principal de la cuenta verificada en esta pestaña, o guest si no hay sesión. */
export function accountPrincipal(accountId: string | null | undefined): string {
  return accountId ? `account-${accountId}` : guestPrincipal();
}

export function readDraft(businessId: string, principal: string): DraftLine[] {
  try {
    const lines: unknown = JSON.parse(sessionStorage.getItem(draftKey(businessId, principal)) ?? "[]");
    return Array.isArray(lines) ? lines.filter((line) => typeof line?.sku === "string" && typeof line?.name === "string"
      && Number.isSafeInteger(line?.priceMinor) && Number.isSafeInteger(line?.quantity) && line.quantity > 0 && line.quantity <= maxQuantity).slice(0, maxLines) : [];
  } catch { return []; }
}

export function writeDraft(businessId: string, principal: string, lines: DraftLine[]) {
  sessionStorage.setItem(draftKey(businessId, principal), JSON.stringify(lines));
}

/** Limpia la cesta y el intento de esa identidad (logout/cambio o éxito). */
export function clearDraft(businessId: string, principal: string, { keepPending = false } = {}) {
  sessionStorage.removeItem(draftKey(businessId, principal));
  if (!keepPending) sessionStorage.removeItem(pendingKey(businessId, principal));
}

/**
 * Transferencia EXPLÍCITA de la cesta invitada a la cuenta al iniciar sesión:
 * sólo si no hay intento pendiente y la cesta de la cuenta está vacía.
 * Devuelve las líneas transferidas o [] si no corresponde.
 */
export function transferGuestDraft(businessId: string, accountId: string): DraftLine[] {
  const account = accountPrincipal(accountId);
  if (sessionStorage.getItem(pendingKey(businessId, account))) return [];
  if (readDraft(businessId, account).length) return [];
  const guestId = guestPrincipal();
  if (sessionStorage.getItem(pendingKey(businessId, guestId))) return [];
  const guest = readDraft(businessId, guestId);
  if (!guest.length) return [];
  writeDraft(businessId, account, guest);
  sessionStorage.removeItem(draftKey(businessId, guestId));
  return guest;
}

export function addDraft(lines: DraftLine[], entry: Omit<DraftLine, "quantity">, quantity: number) {
  const existing = lines.find((line) => line.sku === entry.sku);
  if (existing) return lines.map((line) => line.sku === entry.sku ? { ...entry, quantity: Math.min(maxQuantity, line.quantity + quantity) } : line);
  if (lines.length >= maxLines) return lines;
  return [...lines, { ...entry, quantity }];
}

/**
 * Handoff de la intención de productos de una reserva al borrador SEPARADO.
 * Es una sola vez por reservationId: un refresh no vuelve a sumar.
 * Nunca crea un pedido ni mueve stock.
 */
export function prepareVisitOrder(businessId: string, principal: string, selections: DraftLine[], reservationId?: string) {
  if (sessionStorage.getItem(pendingKey(businessId, principal))) {
    throw new Error("Consultá la solicitud pendiente antes de agregar estos productos.");
  }
  if (reservationId && sessionStorage.getItem(handoffKey(businessId, principal, reservationId))) return;
  const draft = new Map(readDraft(businessId, principal).map((line) => [line.sku, line]));
  for (const selection of selections) {
    const quantity = Math.max(draft.get(selection.sku)?.quantity ?? 0, selection.quantity);
    draft.set(selection.sku, { ...selection, quantity });
  }
  if (draft.size > maxLines) throw new Error("La solicitud admite hasta 50 productos distintos. Podés ajustar tu lista en Productos.");
  writeDraft(businessId, principal, [...draft.values()]);
  if (reservationId) sessionStorage.setItem(handoffKey(businessId, principal, reservationId), "1");
}
