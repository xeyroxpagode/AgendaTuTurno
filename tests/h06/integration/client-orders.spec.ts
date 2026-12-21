import { beforeAll, describe, expect, it } from "vitest";
import { orderQuerySchema } from "@youngkingz/contracts";
import { database } from "../../../apps/api/src/lib/runtime.js";
import { orderCancel, orderConfirm, orderRequest } from "../../../apps/api/src/modules/orders/commands.js";
import { clientOrders, staffOrderDetail } from "../../../apps/api/src/modules/orders/queries.js";
import { assertQaDatabase, createSellableItem, op, seedActor, seedBusiness, sqlCount } from "../support.js";

beforeAll(async () => { await assertQaDatabase(); });

async function clientAccount() {
  const [person] = await database.client`insert into iam.persons(first_name) values ('Cliente QA') returning id`;
  const [account] = await database.client`
    insert into iam.user_accounts(person_id, verified_email, status)
    values (${person!.id}, ${`${op()}@h06.test`}, 'ACTIVE') returning id`;
  return String(account!.id);
}

async function linkClient(
  accountId: string, owner: Awaited<ReturnType<typeof seedActor>>, profileId?: string,
) {
  if (!profileId) {
    const [profile] = await database.client`
      insert into clients.client_profiles(business_id, name) values (${owner.businessId}, 'Cliente QA') returning id`;
    profileId = String(profile!.id);
  }
  await database.client`
    insert into clients.client_account_links(
      business_id, client_profile_id, account_id, auth_method, evidence_reference, authority_id, authority_name, audit_reference)
    values (${owner.businessId}, ${profileId}, ${accountId}, 'staff-verified', 'H06 QA', ${owner.accountId}, 'Owner QA', 'H06 QA')`;
  return profileId;
}

async function fixture() {
  const [businessId, otherBusinessId] = await Promise.all([seedBusiness(), seedBusiness()]);
  const [owner, otherOwner] = await Promise.all([
    seedActor(businessId, "OWNER", "Dueño QA"), seedActor(otherBusinessId, "OWNER", "Otro dueño QA"),
  ]);
  const [accountId, otherAccountId, sharedProfileAccountId] = await Promise.all([
    clientAccount(), clientAccount(), clientAccount(),
  ]);
  const profileId = await linkClient(accountId, owner);
  await Promise.all([
    linkClient(accountId, otherOwner),
    linkClient(otherAccountId, owner),
    linkClient(sharedProfileAccountId, owner, profileId),
  ]);
  const item = await createSellableItem(owner, "H06-CLIENT", 9000, 10);
  const otherItem = await createSellableItem(otherOwner, "H06-OTHER", 7000, 10);
  return {
    owner, otherOwner, businessId, otherBusinessId, accountId, otherAccountId, sharedProfileAccountId,
    request: async (customer: string, business: string = businessId) => {
      const { data } = await orderRequest({ kind: "CLIENT", businessId: business, accountId: customer }, {
        businessId: business, lines: [{ sku: business === businessId ? item.sku : otherItem.sku, quantity: 1 }],
      }, op());
      return String(data.id);
    },
  };
}

describe("H010 V5 — pedidos privados Client H06", () => {
  it("F-09 lista y pagina solo pedidos del vínculo y del negocio; filtra en servidor", async () => {
    const qa = await fixture();
    const first = await qa.request(qa.accountId);
    const second = await qa.request(qa.accountId);
    await qa.request(qa.otherAccountId);
    const sharedProfileOrder = await qa.request(qa.sharedProfileAccountId);
    const otherBusinessOrder = await qa.request(qa.accountId, qa.otherBusinessId);

    const filters = { limit: 1, status: "REQUESTED" };
    const list = (raw: unknown) => clientOrders(qa.accountId, qa.businessId, orderQuerySchema.parse(raw));
    const page1 = await list(filters);
    expect(page1.items).toHaveLength(1);
    expect(page1.nextCursor).toBeTruthy();
    const page2 = await list({ ...filters, cursor: page1.nextCursor });
    expect(page2.items).toHaveLength(1);
    expect(page2.nextCursor).toBeNull();
    expect(new Set([...page1.items, ...page2.items].map((item) => item.id))).toEqual(new Set([first, second]));
    expect(Object.keys(page1.items[0]!).sort()).toEqual([
      "businessId", "createdAt", "currency", "id", "lines", "revision", "status",
      "totalConfirmedMinor", "totalRequestedMinor", "updatedAt",
    ]);
    expect(page1.items[0]!.lines[0]).not.toHaveProperty("locationId");

    expect((await list({ status: "CANCELLED" })).items).toEqual([]);
    expect((await list({ customerKind: "GUEST" })).items).toEqual([]);
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
    expect((await list({ from: tomorrow })).items).toEqual([]);
    await expect(list({ cursor: "invalid" })).rejects.toMatchObject({ name: "ZodError" });

    const otherTenant = await clientOrders(qa.accountId, qa.otherBusinessId, orderQuerySchema.parse({}));
    expect(otherTenant.items.map((item) => item.id)).toEqual([otherBusinessOrder]);
    const sameProfile = await clientOrders(qa.sharedProfileAccountId, qa.businessId, orderQuerySchema.parse({}));
    expect(sameProfile.items.map((item) => item.id)).toEqual([sharedProfileOrder]);
    await expect(clientOrders(qa.otherAccountId, qa.otherBusinessId, orderQuerySchema.parse({})))
      .rejects.toMatchObject({ code: "ORDER_NOT_OWNED", statusCode: 404 });
  });

  it("F-10 cancela una sola vez el pedido propio en fase permitida y revalida vínculo en replay", async () => {
    const qa = await fixture();
    const own = await qa.request(qa.accountId);
    const otherProfile = await qa.request(qa.otherAccountId);
    const otherAccountSameProfile = await qa.request(qa.sharedProfileAccountId);
    const otherBusiness = await qa.request(qa.accountId, qa.otherBusinessId);
    const confirmed = await qa.request(qa.accountId);
    await orderConfirm(qa.owner, confirmed, { expectedRevision: 1 }, op());

    const principal = { kind: "CLIENT", accountId: qa.accountId, businessId: qa.businessId } as const;
    const input = { expectedRevision: 1, reason: "Cancelación QA de cliente" };
    for (const id of [otherProfile, otherAccountSameProfile, otherBusiness]) {
      await expect(orderCancel(principal, id, input, op()))
        .rejects.toMatchObject({ code: "ORDER_NOT_FOUND", statusCode: 404 });
    }
    await expect(orderCancel(principal, confirmed, { ...input, expectedRevision: 2 }, op()))
      .rejects.toMatchObject({ code: "ORDER_NOT_OWNED", statusCode: 403 });

    const operationId = op();
    const original = await orderCancel(principal, own, input, operationId);
    expect(original).toMatchObject({ data: { id: own, status: "CANCELLED", revision: 2 }, replayed: false });
    expect(original.data).not.toHaveProperty("checkoutId");
    expect(await orderCancel(principal, own, input, operationId)).toEqual({ data: original.data, replayed: true });
    await expect(orderCancel({ ...principal, accountId: qa.otherAccountId }, own, input, operationId))
      .rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT", statusCode: 409 });
    expect(await sqlCount(
      "select count(*)::int n from system.audit_events where resource_id=$1 and action='order.cancelled' and actor_account_id=$2",
      [own, qa.accountId],
    )).toBe(1);

    const cancelled = await clientOrders(qa.accountId, qa.businessId, orderQuerySchema.parse({ status: "CANCELLED" }));
    expect(cancelled.items.map((item) => item.id)).toEqual([own]);
    expect(await staffOrderDetail(qa.owner, own)).toMatchObject({ status: "CANCELLED", revision: 2 });
    for (const id of [otherProfile, otherAccountSameProfile]) {
      expect(await staffOrderDetail(qa.owner, id)).toMatchObject({ status: "REQUESTED", revision: 1 });
    }
    expect(await staffOrderDetail(qa.otherOwner, otherBusiness)).toMatchObject({ status: "REQUESTED", revision: 1 });
    expect(await staffOrderDetail(qa.owner, confirmed)).toMatchObject({ status: "CONFIRMED", revision: 2 });

    await database.client`
      update clients.client_account_links set revoked_at=now()
       where business_id=${qa.businessId} and account_id=${qa.accountId}`;
    await expect(orderCancel(principal, own, input, operationId))
      .rejects.toMatchObject({ code: "ORDER_NOT_OWNED", statusCode: 404 });
    expect(await staffOrderDetail(qa.owner, own)).toMatchObject({ status: "CANCELLED", revision: 2 });
  });

  it("TP28 · solicitud Client: DTO propio, una intención, sin CRM automático", async () => {
    const qa = await fixture();
    const [item] = await database.client`select sku from inventory.items where business_id=${qa.businessId} limit 1`;
    const body = { businessId: qa.businessId, lines: [{ sku: String(item!.sku), quantity: 1 }] };

    // Vínculo verificado → pedido con DTO Client acotado (sin campos Staff).
    const operationId = op();
    const created = await orderRequest({ kind: "CLIENT", businessId: qa.businessId, accountId: qa.accountId }, body, operationId);
    const client = created.data as Record<string, unknown>;
    for (const forbidden of ["locationId", "saleId", "checkoutId", "sourceReference", "requestedSnapshot", "confirmedSnapshot"]) {
      expect(client).not.toHaveProperty(forbidden);
      expect(JSON.stringify(client.lines)).not.toContain(forbidden);
    }
    expect(client).toMatchObject({ businessId: qa.businessId, status: "REQUESTED" });
    // Replay: mismo operationId devuelve el mismo pedido, sin duplicar.
    const replay = await orderRequest({ kind: "CLIENT", businessId: qa.businessId, accountId: qa.accountId }, body, operationId);
    expect(replay.replayed).toBe(true);
    expect(replay.data).toEqual(created.data);
    // Reuso del operationId con otro payload: conflicto de idempotencia.
    await expect(orderRequest({ kind: "CLIENT", businessId: qa.businessId, accountId: qa.accountId }, { ...body, lines: [{ sku: String(item!.sku), quantity: 2 }] }, operationId))
      .rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });

    // Cuenta sin vínculo: se rechaza y NO se crea ficha CRM ni pedido.
    const unlinked = await clientAccount();
    const profilesBefore = await sqlCount("select count(*)::int n from clients.client_profiles where business_id=$1", [qa.businessId]);
    await expect(orderRequest({ kind: "CLIENT", businessId: qa.businessId, accountId: unlinked }, body, op()))
      .rejects.toMatchObject({ code: "ORDER_NOT_OWNED", statusCode: 404 });
    expect(await sqlCount("select count(*)::int n from clients.client_profiles where business_id=$1", [qa.businessId])).toBe(profilesBefore);
    // Tampoco se fusiona por teléfono: la cuenta sin vínculo no hereda el perfil de otra.
    expect(await sqlCount("select count(*)::int n from clients.client_account_links where account_id=$1", [unlinked])).toBe(0);

    // Perfil forjado: el clientProfileId del body debe ser el del vínculo.
    await expect(orderRequest({ kind: "CLIENT", businessId: qa.businessId, accountId: qa.accountId }, { ...body, clientProfileId: crypto.randomUUID() }, op()))
      .rejects.toMatchObject({ code: "ORDER_NOT_OWNED" });

    // Otro negocio/otra cuenta: no accede al pedido ajeno.
    await expect(orderCancel({ kind: "CLIENT", businessId: qa.businessId, accountId: qa.otherAccountId }, String(client.id), { expectedRevision: 1, reason: "Prueba ajena" }, op()))
      .rejects.toMatchObject({ code: "ORDER_NOT_FOUND" });

    // Vínculo revocado: el replay vuelve a autorizar y se deniega.
    await database.client`update clients.client_account_links set revoked_at=now() where business_id=${qa.businessId} and account_id=${qa.accountId}`;
    await expect(orderRequest({ kind: "CLIENT", businessId: qa.businessId, accountId: qa.accountId }, body, operationId))
      .rejects.toMatchObject({ code: "ORDER_NOT_OWNED", statusCode: 404 });
  });
});
