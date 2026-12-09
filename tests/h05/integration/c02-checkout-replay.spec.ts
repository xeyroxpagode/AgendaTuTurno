import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import type { Actor } from "../../../apps/api/src/modules/iam/authorization.js";
import { createCheckout } from "../../../apps/api/src/modules/checkout/commands.js";
import { database } from "../../../apps/api/src/lib/runtime.js";
import { assertQaDatabase, createProductSale, createSellableItem, expectCode, op, openCash, seedActor, seedBusiness } from "../support.js";

/**
 * C02 · Un replay exacto del mismo checkout debe devolver el recurso ya
 * persistido, sin conflicto artificial ni segundo efecto. La identidad del
 * recurso deriva del operation_id, no de un UUID generado en cada llamada.
 */
describe("C02 · idempotencia de checkout con el mismo operation_id", () => {
  let owner: Actor;
  let other: Actor;
  let body: { saleId: string; cashSessionId: string; deliver: boolean; components: Array<{ method: "CASH"; amountMinor: number; tenderedMinor: number; changeMinor: number }> };
  let operationId: string;

  beforeAll(async () => {
    await assertQaDatabase();
    const businessId = await seedBusiness("C02 Replay checkout QA");
    owner = await seedActor(businessId, "OWNER", "Dueño C02 checkout");
    other = await seedActor(businessId, "RECEPTIONIST", "Otro cajero C02");
    const item = await createSellableItem(owner, `C02-${randomUUID().slice(0, 6)}`, 5_000, 4);
    body = {
      saleId: await createProductSale(owner, item.sku, item.locationId, 1, 5_000),
      cashSessionId: (await openCash(owner, "Caja C02 replay QA")).cashSessionId,
      deliver: false,
      components: [{ method: "CASH", amountMinor: 5_000, tenderedMinor: 5_000, changeMinor: 0 }]
    };
    operationId = op();
  });

  it("segundo intento idéntico devuelve el mismo checkout, sin duplicar dinero ni caja", async () => {
    const first = await createCheckout(owner, body, operationId);
    expect(first.replayed).toBe(false);
    const replay = await createCheckout(owner, body, operationId);
    expect(replay.replayed).toBe(true);
    expect(String(replay.data.id)).toBe(String(first.data.id));
    expect(Number(replay.data.confirmedMinor)).toBe(5_000);

    const [checkouts] = await database.client`
      select count(*)::int n from checkout.checkouts
       where business_id = ${owner.businessId} and operation_id = ${operationId}`;
    expect(Number(checkouts!.n)).toBe(1);
    const [money] = await database.client`
      select count(*)::int n from money.money_operations
       where business_id = ${owner.businessId} and operation_id = ${operationId}`;
    expect(Number(money!.n)).toBe(1);
    const [cash] = await database.client`
      select count(*)::int n from cash.cash_movements
       where business_id = ${owner.businessId} and operation_id = ${operationId}`;
    expect(Number(cash!.n)).toBe(1);
  });

  it("otro actor con la misma identidad no puede apropiarse del intento", async () => {
    await expectCode(createCheckout(other, body, operationId), "IDEMPOTENCY_CONFLICT");
  });
});
