import { beforeEach, describe, expect, it } from "vitest";
import {
  accountPrincipal, addDraft, clearDraft, draftKey, guestPrincipal, handoffKey,
  pendingKey, prepareVisitOrder, readDraft, transferGuestDraft, writeDraft, maxQuantity,
} from "../../../apps/web/src/features/orders/order-draft";

/**
 * TP29 · REV-C06.02 · PRO-08 / PRO-33 · Aislamiento de cesta por negocio y
 * principal, transferencia explícita y handoff una sola vez.
 */

class MemoryStorage {
  private readonly map = new Map<string, string>();
  getItem(key: string) { return this.map.get(key) ?? null; }
  setItem(key: string, value: string) { this.map.set(key, String(value)); }
  removeItem(key: string) { this.map.delete(key); }
  clear() { this.map.clear(); }
}

const businessA = "biz-a";
const businessB = "biz-b";
const account1 = "account-11111111-1111-4111-8111-111111111111";
const account2 = "account-22222222-2222-4222-8222-222222222222";
const line = (sku: string, quantity = 1) => ({ sku, name: `Producto ${sku}`, priceMinor: 1000, quantity });

beforeEach(() => { (globalThis as { sessionStorage: MemoryStorage }).sessionStorage = new MemoryStorage(); });

describe("cesta aislada por negocio y principal (TP29)", () => {
  it("dos cuentas y dos negocios en el mismo navegador no mezclan cestas", () => {
    writeDraft(businessA, account1, [line("A1")]);
    writeDraft(businessA, account2, [line("B1")]);
    writeDraft(businessB, account1, [line("C1")]);

    expect(readDraft(businessA, account1).map((entry) => entry.sku)).toEqual(["A1"]);
    expect(readDraft(businessA, account2).map((entry) => entry.sku)).toEqual(["B1"]);
    expect(readDraft(businessB, account1).map((entry) => entry.sku)).toEqual(["C1"]);
    // La sesión invitada no ve cestas de cuentas.
    expect(readDraft(businessA, guestPrincipal())).toEqual([]);
  });

  it("la clave incluye principal y negocio (no hay cesta compartida)", () => {
    expect(draftKey(businessA, account1)).not.toBe(draftKey(businessA, account2));
    expect(draftKey(businessA, account1)).not.toBe(draftKey(businessB, account1));
    expect(pendingKey(businessA, account1)).not.toBe(pendingKey(businessA, account2));
    expect(accountPrincipal(undefined)).toBe(guestPrincipal());
  });

  it("transferencia al login sólo con consentimiento (función explícita) y sin intento pendiente", () => {
    writeDraft(businessA, guestPrincipal(), [line("G1", 2)]);
    // Con un intento pendiente no se transfiere nada.
    sessionStorage.setItem(pendingKey(businessA, account1), JSON.stringify({ operationId: "op" }));
    expect(transferGuestDraft(businessA, account1.replace("account-", ""))).toEqual([]);
    sessionStorage.removeItem(pendingKey(businessA, account1));

    const moved = transferGuestDraft(businessA, account1.replace("account-", ""));
    expect(moved.map((entry) => entry.sku)).toEqual(["G1"]);
    expect(readDraft(businessA, account1)).toHaveLength(1);
    // El invitado queda vacío: no se transfiere dos veces.
    expect(readDraft(businessA, guestPrincipal())).toEqual([]);
    expect(transferGuestDraft(businessA, account1.replace("account-", ""))).toEqual([]);
  });

  it("no pisa una cesta de cuenta existente", () => {
    writeDraft(businessA, guestPrincipal(), [line("G1")]);
    writeDraft(businessA, account1, [line("OWN")]);
    expect(transferGuestDraft(businessA, account1.replace("account-", ""))).toEqual([]);
    expect(readDraft(businessA, account1).map((entry) => entry.sku)).toEqual(["OWN"]);
  });

  it("handoff de productos de la reserva una sola vez por reservationId", () => {
    const reservationId = "res-1";
    prepareVisitOrder(businessA, guestPrincipal(), [line("X", 1)], reservationId);
    expect(sessionStorage.getItem(handoffKey(businessA, guestPrincipal(), reservationId))).toBe("1");
    // Refresh/segundo pase: no suma de nuevo.
    prepareVisitOrder(businessA, guestPrincipal(), [line("X", 1)], reservationId);
    expect(readDraft(businessA, guestPrincipal())[0]!.quantity).toBe(1);
    // Otra reserva sí transfiere.
    prepareVisitOrder(businessA, guestPrincipal(), [line("Y", 1)], "res-2");
    expect(readDraft(businessA, guestPrincipal()).map((entry) => entry.sku).sort()).toEqual(["X", "Y"]);
  });

  it("un intento pendiente bloquea el handoff; el alta respeta el máximo por línea", () => {
    sessionStorage.setItem(pendingKey(businessA, guestPrincipal()), JSON.stringify({ operationId: "op" }));
    expect(() => prepareVisitOrder(businessA, guestPrincipal(), [line("X")], "res-3")).toThrow(/pendiente/);

    let lines = addDraft([], line("Z", 1), maxQuantity);
    lines = addDraft(lines, line("Z", 1), 5);
    expect(lines[0]!.quantity).toBe(maxQuantity);
  });

  it("clearDraft elimina cesta e intento de esa identidad sin tocar otras", () => {
    writeDraft(businessA, account1, [line("A1")]);
    sessionStorage.setItem(pendingKey(businessA, account1), "{}");
    writeDraft(businessA, account2, [line("B1")]);
    clearDraft(businessA, account1);
    expect(readDraft(businessA, account1)).toEqual([]);
    expect(sessionStorage.getItem(pendingKey(businessA, account1))).toBeNull();
    expect(readDraft(businessA, account2)).toHaveLength(1);
  });
});
