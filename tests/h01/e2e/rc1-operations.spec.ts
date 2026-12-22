import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createOwnerContext, cleanupContext, signIn, apiRequest } from "./helpers";

test("Owner actualiza Staff, reemite y revoca invitaciones y consulta auditoría y stock", async () => {
  const ctx = await createOwnerContext();
  try {
    const token = await signIn(ctx.email, ctx.password);
    async function call(method: string, path: string, body?: unknown, operation?: string) {
      const res = await apiRequest(token, method, "/v1/" + path, body, operation);
      expect(res.status, method + " " + path + " " + (res.json?.error?.code ?? "")).toBe(200);
      return res.json.data ?? res.json;
    }
    const member = await call("POST", "staff", {
      firstName: "Prueba", lastName: "Equipo", email: `equipo-${ctx.suffix}@example.com`, inviteNow: true, roles: ["BARBER"],
    });
    const path = "staff/" + member.id;
    await call("PATCH", path, { firstName: "Actualizado", revision: Number((await call("GET", path)).revision) });
    expect((await call("GET", path)).firstName).toBe("Actualizado");
    const next = await call("POST", "invitations/" + member.invitationId + "/reissue");
    expect(next.id).not.toBe(member.invitationId);
    await call("POST", "invitations/" + next.id + "/revoke");
    expect(await call("GET", path + "/invitations")).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: member.invitationId, status: "SUPERSEDED" }),
      expect.objectContaining({ id: next.id, status: "REVOKED" }),
    ]));
    expect(await call("GET", "audit")).toContainEqual(expect.objectContaining({ resourceId: member.id, action: "staff.created" }));
    const op = randomUUID();
    const item = await call("POST", "inventory/items", { sku: "S03", name: "Insumo S03", use: "INTERNAL", costMinor: 500 }, op);
    expect(await call("GET", "inventory/operations/" + op)).toMatchObject({ operationId: op, status: "SUCCEEDED", responseBody: { id: item.id } });
  } finally {
    await ctx.db`delete from inventory.items where business_id=${ctx.businessId} and sku='S03'`;
    await cleanupContext(ctx);
  }
});
