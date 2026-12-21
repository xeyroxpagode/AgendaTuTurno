import { beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { roleCapabilities } from "@youngkingz/contracts";
import { buildApp } from "../../../apps/api/src/app.js";
import { database } from "../../../apps/api/src/lib/runtime.js";
import { orderRequest, orderConfirm, orderPrepare, orderReady, orderDeliver, orderCancel, reissueCredential } from "../../../apps/api/src/modules/orders/commands.js";
import { guestOrderTracking, orderHistory, staffOrderDetail } from "../../../apps/api/src/modules/orders/queries.js";
import { assertQaDatabase, createSellableItem, expectCode, openCash, op, seedActor, seedBusiness, sqlCount } from "../support.js";

beforeAll(async () => { await assertQaDatabase(); });

describe("F01 / WP-9 — oráculos SQL de H06 sobre QA aislada", () => {
  it("Q36/Q39: recorrido completo REQUESTED→DELIVERED con una Sale y un movimiento", async () => {
    const businessId = await seedBusiness();
    const actor = await seedActor(businessId, "OWNER", `Owner-${randomUUID().slice(0, 6)}`);
    const item = await createSellableItem(actor, `RET-${randomUUID().slice(0, 6)}`, 5000, 10);
    const cashSessionId = await openCash(actor);

    const created = await orderRequest(
      { kind: "STAFF", actor },
      { businessId, lines: [{ sku: item.sku, quantity: 2 }], contact: { name: "Ana Retiro" } },
      op()
    );
    const orderId = String((created.data as { id: string }).id);
    expect((created.data as { status: string }).status).toBe("REQUESTED");
    expect(await sqlCount("select count(*)::int n from inventory.commitments where source_reference=$1", [`order:${orderId}`])).toBe(0);

    const confirmed = await orderConfirm(actor, orderId, { expectedRevision: 1 }, op());
    expect((confirmed.data as { status: string }).status).toBe("CONFIRMED");
    expect(await sqlCount("select count(*)::int n from inventory.commitments where source_reference=$1 and state='ACTIVE'", [`order:${orderId}`])).toBe(1);

    await orderPrepare(actor, orderId, { expectedRevision: 2, checklist: [{ sku: item.sku, done: true }] }, op());
    await orderReady(actor, orderId, { expectedRevision: 3, verifiedLines: [{ sku: item.sku, quantity: 2 }] }, op());
    expect(await sqlCount("select count(*)::int n from inventory.movements where source_reference=$1", [`order:${orderId}`])).toBe(0);

    const deliveryId = op();
    const deliveryInput = {
      expectedRevision: 4,
      receiver: { kind: "CUSTOMER", name: "Ana Retiro", verificationMethod: "DOCUMENT" },
      components: [{ method: "CASH", amountMinor: 10000, outcome: "CONFIRMED" }],
      cashSessionId
    };
    const delivered = await orderDeliver(actor, orderId, deliveryInput, deliveryId);
    expect((delivered.data as { status: string }).status).toBe("DELIVERED");
    await expect(orderDeliver(actor, orderId, deliveryInput, deliveryId)).resolves.toEqual({ ...delivered, replayed: true });
    await expect(orderDeliver(actor, orderId, { ...deliveryInput, components: [{ ...deliveryInput.components[0]!, amountMinor: 9900 }] }, deliveryId))
      .rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
    const unrelatedId = op();
    await orderRequest({ kind: "STAFF", actor }, { businessId, lines: [{ sku: item.sku, quantity: 1 }] }, unrelatedId);
    await expect(orderDeliver(actor, orderId, deliveryInput, unrelatedId)).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });

    const [[sale], [delivery], [singleSale], [singleDelivery], [receipt]] = await Promise.all([
      database.client`select count(*)::int n from sales.sales where source='DIRECT' and id=(select sale_id from orders.product_orders where id=${orderId})`,
      database.client`select count(*)::int n from inventory.movements where kind='DELIVERY' and source_reference=${`order:${orderId}`}`,
      database.client`select orders.assert_single_sale(${orderId},${businessId}) ok`,
      database.client`select orders.assert_single_delivery(${orderId},${businessId}) ok`,
      database.client`select count(*)::int n from orders.order_delivery_receipts where "orderId"=${orderId}`
    ]);
    expect(Number(sale!.n)).toBe(1);
    expect(Number(delivery!.n)).toBe(1);
    expect(Boolean(singleSale!.ok)).toBe(true);
    expect(Boolean(singleDelivery!.ok)).toBe(true);
    expect(Number(receipt!.n)).toBe(1);
  });

  it("Q13: fallo en una línea revierte todos los compromisos y NO marca REJECTED", async () => {
    const businessId = await seedBusiness();
    const actor = await seedActor(businessId, "OWNER", `Owner-${randomUUID().slice(0, 6)}`);
    const good = await createSellableItem(actor, `OK-${randomUUID().slice(0, 6)}`, 5000, 10);
    const short = await createSellableItem(actor, `NO-${randomUUID().slice(0, 6)}`, 3000, 10);
    // Consumir físicamente todo el stock del segundo SKU antes de confirmar.
    const { createMovement } = await import("../../../apps/api/src/modules/inventory/commands.js");
    await createMovement(actor, {
      kind: "LOSS",
      lines: [{ sku: short.sku, locationId: short.locationId, purpose: "SALE", quantity: 10 }],
      reason: "Inducir fallo controlado Q13",
      effectiveAt: new Date().toISOString()
    }, op());

    const created = await orderRequest({ kind: "STAFF", actor }, {
      businessId,
      lines: [{ sku: good.sku, quantity: 1 }, { sku: short.sku, quantity: 1 }]
    }, op());
    const orderId = String((created.data as { id: string }).id);
    await expectCode(orderConfirm(actor, orderId, { expectedRevision: 1 }, op()), "INSUFFICIENT_SELLABLE_STOCK");

    const [order, commitments, confirmedEvents, rejected] = await Promise.all([
      database.client`select status::text status, revision::int revision from orders.product_orders where id=${orderId}`,
      database.client`select count(*)::int n from inventory.commitments where source_reference=${`order:${orderId}`}`,
      database.client`select count(*)::int n from orders.order_transitions where "orderId"=${orderId} and "toStatus"='CONFIRMED'`,
      database.client`select count(*)::int n from orders.order_transitions where "orderId"=${orderId} and "toStatus"='REJECTED'`
    ]);
    expect(String(order[0]!.status)).toBe("REQUESTED");
    expect(Number(order[0]!.revision)).toBe(1);
    expect(Number(commitments[0]!.n)).toBe(0);
    expect(Number(confirmedEvents[0]!.n)).toBe(0);
    expect(Number(rejected[0]!.n)).toBe(0);
  });

  it("Q25/Q26/Q27: credencial invitada privada, reemisión y revocación", async () => {
    const businessId = await seedBusiness();
    const owner = await seedActor(businessId, "OWNER", `Owner-${randomUUID().slice(0, 6)}`);
    const item = await createSellableItem(owner, `GUE-${randomUUID().slice(0, 6)}`, 7000, 5);

    const created = await orderRequest(
      { kind: "GUEST", businessId, orderId: "", credentialToken: "" },
      { businessId, lines: [{ sku: item.sku, quantity: 1 }] },
      op()
    );
    const orderId = String((created.data as { id: string }).id);
    const token = String((created.data as { credential: { token: string } }).credential.token);

    expect((await guestOrderTracking(token, businessId, orderId)).status).toBe("REQUESTED");
    await expectCode(guestOrderTracking("invalid-token-with-length-123456789", businessId, orderId), "ORDER_CREDENTIAL_INVALID");

    const reissued = await reissueCredential(owner, orderId, { reason: "Credencial extraviada en QA" }, op());
    const newToken = String((reissued.data as { credential: { token: string } }).credential.token);
    expect(newToken).not.toBe(token);
    await expectCode(guestOrderTracking(token, businessId, orderId), "ORDER_CREDENTIAL_REVOKED");
    expect((await guestOrderTracking(newToken, businessId, orderId)).status).toBe("REQUESTED");

    // TP30 · REV-C07.04: el invitado cancela con SU credencial, una sola vez por operationId.
    const principal = { kind: "GUEST" as const, businessId, orderId, credentialToken: newToken };
    await expectCode(orderCancel({ ...principal, credentialToken: token }, orderId, { expectedRevision: 1, reason: "Credencial revocada" }, op()), "ORDER_CREDENTIAL_INVALID");
    const operationId = op();
    const cancelled = await orderCancel(principal, orderId, { expectedRevision: 1, reason: "Ya no lo necesita" }, operationId);
    expect(cancelled.data).toMatchObject({ status: "CANCELLED", revision: 2 });
    const replay = await orderCancel(principal, orderId, { expectedRevision: 1, reason: "Ya no lo necesita" }, operationId);
    expect(replay.replayed).toBe(true);
    expect(replay.data).toEqual(cancelled.data);
    // Cancelado no se vuelve a cancelar con otra revisión.
    await expectCode(orderCancel(principal, orderId, { expectedRevision: 2, reason: "Otra vez" }, op()), "ORDER_STATE_INVALID");
  });

  it("A guest can recover only their own cancellation through the public operation endpoint", async () => {
    const businessId = await seedBusiness();
    const owner = await seedActor(businessId, "OWNER", "Owner");
    const item = await createSellableItem(owner, `SCOPE-${randomUUID().slice(0, 6)}`, 7000, 5);
    const guest = { kind: "GUEST" as const, businessId, orderId: "", credentialToken: "" };
    const purchase = { businessId, lines: [{ sku: item.sku, quantity: 1 }] };
    const otherCommand = op();
    const first = await orderRequest(guest, purchase, otherCommand);
    const second = await orderRequest(guest, purchase, op());
    const orderId = first.data.id as string;
    const secondId = second.data.id as string;
    const { token } = first.data.credential as { token: string };
    const otherToken = (second.data.credential as { token: string }).token;
    expect(first.data).toEqual({
      id: orderId, status: "REQUESTED", revision: 1, totalRequestedMinor: 7000, totalConfirmedMinor: null,
      lines: [{ sku: item.sku, name: `Artículo ${item.sku}`, quantity: 1, confirmedQuantity: null }],
      credential: { token: expect.any(String) },
    });
    const cancelInput = { expectedRevision: 1, reason: "Cancelación de prueba" };
    const ownCancellation = op();
    const otherCancellation = op();
    const principal = { ...guest, orderId, credentialToken: token };
    const cancellation = await orderCancel(principal, orderId, cancelInput, ownCancellation);
    await orderCancel({ ...guest, orderId: secondId, credentialToken: otherToken }, secondId, cancelInput, otherCancellation);
    expect(cancellation.data).toEqual({
      id: orderId, status: "CANCELLED", revision: 2, totalRequestedMinor: 7000, totalConfirmedMinor: null,
      lines: [{ sku: item.sku, name: `Artículo ${item.sku}`, quantity: 1, confirmedQuantity: null }],
    });

    const app = await buildApp();
    try {
      const path = (attempt: string) => `/v1/public/orders/${orderId}/operations/${attempt}?businessId=${businessId}`;
      const headers = { "x-order-credential": token };
      const own = await app.inject({ method: "GET", url: path(ownCancellation), headers });
      expect(own.statusCode).toBe(200);
      expect(own.json().data).toMatchObject({
        operationId: ownCancellation, status: "SUCCEEDED", responseStatus: 200,
        responseBody: { id: orderId, status: "CANCELLED", revision: 2 },
      });
      expect(own.json().data.responseBody).toEqual({ id: orderId, status: "CANCELLED", revision: 2 });
      for (const attempt of [otherCancellation, otherCommand, op()]) {
        const denied = await app.inject({ method: "GET", url: path(attempt), headers });
        expect(denied.statusCode).toBe(404);
        expect(denied.json()).toEqual({ error: { code: "ORDER_NOT_FOUND", message: expect.any(String) } });
      }
      const wrongCredential = await app.inject({
        method: "GET", url: path(ownCancellation), headers: { "x-order-credential": otherToken },
      });
      expect(wrongCredential.statusCode).toBe(404);
      expect(wrongCredential.json().error.code).toBe("ORDER_CREDENTIAL_INVALID");
    } finally {
      await app.close();
    }
  });

  it("el replay de confirmación vuelve a verificar la responsabilidad activa de la misma cuenta", async () => {
    const businessId = await seedBusiness("QA Pedido multirol");
    const owner = await seedActor(businessId, "OWNER", "Owner");
    const item = await createSellableItem(owner, `ROL-${randomUUID().slice(0, 6)}`, 3000, 2);
    const created = await orderRequest({ kind: "STAFF", actor: owner }, {
      businessId, lines: [{ sku: item.sku, quantity: 1 }],
    }, op());
    const orderId = String(created.data.id);
    const operationId = op();
    const input = { expectedRevision: 1 };
    const result = await orderConfirm(owner, orderId, input, operationId);
    expect(result).toMatchObject({ replayed: false, data: { status: "CONFIRMED", revision: 2 } });
    expect(await orderConfirm(owner, orderId, input, operationId)).toEqual({ replayed: true, data: result.data });

    const [assignment] = await database.client`
      insert into iam.role_assignments (business_id,staff_member_id,role,effective_at)
      values (${businessId},${owner.staffMemberId},'BARBER',now()) returning id`;
    await database.client`update iam.access_sessions set active_role_assignment_id=${assignment!.id},
      context_revision=context_revision+1 where id=${owner.accessSessionId}`;
    await expectCode(orderConfirm(owner, orderId, input, operationId), "FORBIDDEN");
    await expectCode(orderConfirm({
      ...owner, role: "BARBER", roleAssignmentId: String(assignment!.id),
      contextRevision: owner.contextRevision + 1, capabilities: new Set(roleCapabilities.BARBER),
    }, orderId, input, operationId), "FORBIDDEN");
    expect(await sqlCount("select count(*)::int n from inventory.commitments where source_reference=$1 and state='ACTIVE'", [`order:${orderId}`])).toBe(1);
  });

  it("ARC-04 devuelve historial paginado del pedido correcto fuera de los cien eventos recientes", async () => {
    const businessId = await seedBusiness("QA Historial");
    const owner = await seedActor(businessId, "OWNER", "Owner");
    const reception = await seedActor(businessId, "RECEPTIONIST", "Recepción");
    const barber = await seedActor(businessId, "BARBER", "Barber");
    const outsider = await seedActor(await seedBusiness("QA Historial ajeno"), "OWNER", "Owner ajeno");
    const item = await createSellableItem(owner, `HIST-${randomUUID().slice(0, 6)}`, 2000, 2);
    const create = () => orderRequest({ kind: "STAFF", actor: owner }, { businessId, lines: [{ sku: item.sku, quantity: 1 }] }, op());
    const [first, second] = [await create(), await create()];
    const orderId = String(first.data.id);
    const otherOrder = String(second.data.id);
    const [old] = await database.client`
      insert into system.audit_events(business_id,action,resource_type,resource_id,outcome,occurred_at,changes)
      values (${businessId},'order.incident.money_unknown','PRODUCT_ORDER',${orderId},'UNKNOWN','2025-01-01T12:00:00.123456Z','{"private":"internal"}')
      returning id`;
    await database.client`
      insert into system.audit_events(business_id,action,resource_type,resource_id,outcome)
      select ${businessId},'order.ready','PRODUCT_ORDER',${otherOrder},'SUCCEEDED' from generate_series(1,105)`;
    const page = await orderHistory(reception, orderId, { limit: 1 });
    expect(page.items).toEqual([{ id: expect.any(String), action: "order.requested", occurredAt: expect.any(String) }]);
    expect(page.nextCursor).toEqual(expect.any(String));
    const older = await orderHistory(reception, orderId, { limit: 1, cursor: page.nextCursor });
    expect(older).toEqual({ items: [{
      id: old!.id, action: "order.incident.money_unknown", occurredAt: "2025-01-01T12:00:00.123456Z",
    }], nextCursor: null });
    await expectCode(orderHistory(barber, orderId, {}), "FORBIDDEN");
    await expectCode(orderHistory(outsider, orderId, {}), "ORDER_NOT_FOUND");
  });

  it("Q29: UUID de otro negocio ⇒ 404 + evento DENIED; sin fuga de scope", async () => {
    const businessA = await seedBusiness("QA A");
    const businessB = await seedBusiness("QA B");
    const ownerA = await seedActor(businessA, "OWNER", "OwnerA");
    const ownerB = await seedActor(businessB, "OWNER", "OwnerB");
    const item = await createSellableItem(ownerA, `ISO-${randomUUID().slice(0, 6)}`, 1000, 2);
    const created = await orderRequest({ kind: "STAFF", actor: ownerA }, {
      businessId: businessA, lines: [{ sku: item.sku, quantity: 1 }]
    }, op());
    const orderId = String((created.data as { id: string }).id);

    await expectCode(orderConfirm(ownerB, orderId, { expectedRevision: 1 }, op()), "ORDER_NOT_FOUND");
    await expectCode(staffOrderDetail(ownerB, orderId), "ORDER_NOT_FOUND");
    const denied = await database.client`
      select count(*)::int n from system.audit_events
       where business_id=${businessB} and resource_id=${orderId} and outcome='DENIED'`;
    expect(Number(denied[0]!.n)).toBeGreaterThanOrEqual(1);
  });
});
