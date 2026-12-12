import { expect, test } from "@playwright/test";
import { createOwnerContext, cleanupContext, signIn, apiRequest } from "./helpers";

let ctx: Awaited<ReturnType<typeof createOwnerContext>>;
test.beforeAll(async () => { ctx = await createOwnerContext(); });
test.afterAll(async () => { await cleanupContext(ctx); });

test("E2E-10 multirole context switching", async ({ page, context }) => {
  const token = await signIn(ctx.email, ctx.password);
  // add BARBER role to owner
  const get = await apiRequest(token, "GET", `/v1/staff/${ctx.staffId}`);
  const rev = get.json.revision ?? get.json.data?.revision;
  const roleChange = await apiRequest(token, "PATCH", `/v1/staff/${ctx.staffId}/roles`, { roles: ["OWNER", "BARBER"], revision: Number(rev) });
  expect(roleChange.status).toBe(200);
  const ctxs = await apiRequest(token, "GET", "/v1/iam/contexts");
  expect(Array.isArray(ctxs.json) ? ctxs.json.length : ctxs.json.data?.length).toBeGreaterThanOrEqual(2);
  const current = await apiRequest(token, "GET", "/v1/iam/context");
  const barber = (Array.isArray(ctxs.json) ? ctxs.json : ctxs.json.data).find((c: any) => c.role === "BARBER");

  await page.goto("/login");
  const email = page.getByLabel("Correo", { exact: true });
  await expect(email).toBeEnabled();
  await email.fill(ctx.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(ctx.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/resumen$/);
  const otherTab = await context.newPage();
  await otherTab.goto("/resumen");
  await expect(otherTab.getByRole("heading", { name: "Resumen", exact: true })).toBeVisible();
  await page.goto("/context");
  await expect(page.getByRole("button", { name: "Cambiar a Barbero" })).toBeEnabled();
  const switchUrl = "**/v1/iam/context";
  let committed = false;
  await page.route(switchUrl, async route => {
    if (route.request().method() !== "PUT") return route.continue();
    const result = await route.fetch();
    committed = result.ok();
    await route.abort("failed");
  });
  await page.getByRole("button", { name: "Cambiar a Barbero" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/agenda");
  expect(committed).toBe(true);
  await expect(otherTab.getByRole("heading", { name: "Acceso restringido" })).toBeVisible();
  await expect(otherTab.getByRole("heading", { name: "Resumen", exact: true })).toHaveCount(0);
  await otherTab.close();

  const sw = await apiRequest(token, "PUT", "/v1/iam/context", { roleAssignmentId: barber.roleAssignmentId, revision: Number(current.json.revision ?? current.json.data?.revision) });
  expect(sw.status).toBe(200);
  // barber cannot list staff
  const denied = await apiRequest(token, "GET", "/v1/staff");
  expect(denied.status).toBe(403);
});
