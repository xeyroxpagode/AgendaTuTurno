export type DraftLine = { sku: string; name: string; priceMinor: number; quantity: number };

export const maxLines = 50;
export const maxQuantity = 99;
export const draftKey = (businessId: string) => `ykz-h06-draft:${businessId}`;
export const pendingKey = (businessId: string) => `ykz-h06-pending:${businessId}`;

export function readDraft(businessId: string): DraftLine[] {
  try {
    const lines: unknown = JSON.parse(sessionStorage.getItem(draftKey(businessId)) ?? "[]");
    return Array.isArray(lines) ? lines.filter((line) => typeof line?.sku === "string" && typeof line?.name === "string"
      && Number.isSafeInteger(line?.priceMinor) && Number.isSafeInteger(line?.quantity) && line.quantity > 0 && line.quantity <= maxQuantity).slice(0, maxLines) : [];
  } catch { return []; }
}

export function addDraft(lines: DraftLine[], entry: Omit<DraftLine, "quantity">, quantity: number) {
  const existing = lines.find((line) => line.sku === entry.sku);
  if (existing) return lines.map((line) => line.sku === entry.sku ? { ...entry, quantity: Math.min(maxQuantity, line.quantity + quantity) } : line);
  if (lines.length >= maxLines) return lines;
  return [...lines, { ...entry, quantity }];
}

export function prepareVisitOrder(businessId: string, selections: DraftLine[]) {
  if (sessionStorage.getItem(pendingKey(businessId))) {
    throw new Error("Consultá la solicitud pendiente antes de agregar estos productos.");
  }
  const draft = new Map(readDraft(businessId).map((line) => [line.sku, line]));
  for (const selection of selections) {
    const quantity = Math.max(draft.get(selection.sku)?.quantity ?? 0, selection.quantity);
    draft.set(selection.sku, { ...selection, quantity });
  }
  if (draft.size > maxLines) throw new Error("La solicitud admite hasta 50 productos distintos. Podés ajustar tu lista en Productos.");
  sessionStorage.setItem(draftKey(businessId), JSON.stringify([...draft.values()]));
}
