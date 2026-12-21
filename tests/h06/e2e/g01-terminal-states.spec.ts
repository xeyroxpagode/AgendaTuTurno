import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  assertG01Database, createG01Context, createSellableItem, g01Api, g01Count, g01Scalar,
  type G01Context, mirrorBrowserSession } from "../g01/runtime.js";

/** FC-01 — estados terminales ejecutados en navegador real con sesiones reales. */
test.describe.serial("G01 terminal states (REJECTED / CANCELLED)", () => {
  let owner: G01Context;
  let sku: string;

  test.beforeAll(async () => {
    await assertG01Database();
    owner = await createG01Context("OWNER");
    const item = await createSellableItem(owner, `TER-${owner.suffix}`.slice(0, 30).toUpperCase(), 7000, 10);
    sku = item.sku;
  });
  test.afterAll(async () => { await owner?.db.end(); });

  async function createGuestOrder(page: Page): Promise<string> {
    const response = await page.request.post(`${g01Api}/v1/public/orders`, {
      headers: { "content-type": "application/json", "x-operation-id": randomUUID() },
      data: { businessId: owner.businessId, lines: [{ sku, quantity: 1 }] }
    });
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { data: { id: string; status: string } };
    expect(body.data.status).toBe("REQUESTED");
    return body.data.id;
  }

  async function loginAndOpen(page: Page) {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(owner.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
    const signed = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith("/auth/v1/token") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Ingresar" }).click();
    expect((await signed).status()).toBe(200);
    await mirrorBrowserSession(page, owner.db);
    await page.goto("/inicio-equipo");
    await page.waitForURL(/\/resumen/, { timeout: 20000 });
    await page.goto("/inventario");
    await page.getByRole("button", { name: "Más opciones de inventario" }).click();
    await page.getByRole("button", { name: "Pedidos" }).click();
    await expect(page.getByRole("heading", { name: "Pedidos de productos" })).toBeVisible();
    await expect(page.getByText("Cargando pedidos…")).toHaveCount(0);
  }

  test("FC-01a REQUESTED → REJECTED con motivo, persistencia, historial y refresh", async ({ page }, info) => {
    const orderId = await createGuestOrder(page);
    await loginAndOpen(page);
    const row = page.locator(".ord-row").filter({ hasText: orderId.slice(0, 8) });
    await expect(row).toBeVisible();
    await row.click();
    await page.getByRole("button", { name: "Rechazar" }).click();
    await page.getByLabel("Motivo").fill("Producto sin stock permanente - QA");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    await expect(page.getByText("Operación registrada.")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".ord-detail .ord-badge").filter({ hasText: "Rechazado" })).toBeVisible();

    expect(await g01Count("select status='REJECTED' n from orders.product_orders where id=$1", [orderId])).toBe(1);
    expect(await g01Count("select rejection_reason is not null n from orders.product_orders where id=$1", [orderId])).toBe(1);
    expect(await g01Count("select count(*)::int n from orders.order_transitions where \"orderId\"=$1 and \"toStatus\"='REJECTED'", [orderId])).toBe(1);
    await page.reload();
    await page.goto("/inventario");
    await page.getByRole("button", { name: "Más opciones de inventario" }).click();
    await page.getByRole("button", { name: "Pedidos" }).click();
    await expect(page.locator(".ord-row").filter({ hasText: orderId.slice(0, 8) }).locator(".ord-badge").filter({ hasText: "Rechazado" })).toBeVisible();
    await page.screenshot({ path: info.outputPath("REJECTED.png"), fullPage: true });
  });

  test("FC-01b CONFIRMED → CANCELLED con liberación de commitments y refresh", async ({ page }, info) => {
    const orderId = await createGuestOrder(page);
    await loginAndOpen(page);
    const row = page.locator(".ord-row").filter({ hasText: orderId.slice(0, 8) });
    await expect(row).toBeVisible();
    await row.click();
    await page.getByRole("button", { name: "Confirmar pedido" }).click();
    await expect(page.getByText("Operación registrada.")).toBeVisible({ timeout: 15000 });
    expect(await g01Count("select count(*)::int n from inventory.commitments where source_reference=$1 and state='ACTIVE'", [`order:${orderId}`])).toBe(1);

    const apiErrors: string[] = [];
    page.on("response", async (response) => {
      if (response.status() >= 400 && response.url().includes("/v1/")) {
        apiErrors.push(`${response.status()} ${new URL(response.url()).pathname} ${(await response.text().catch(() => "")).slice(0, 400)}`);
      }
    });
    await page.getByRole("button", { name: "Cancelar pedido" }).click();
    await page.getByLabel("Motivo").fill("Cancelación autorizada QA");
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    try {
      await expect(page.locator(".ord-detail .ord-badge").filter({ hasText: "Cancelado" })).toBeVisible({ timeout: 15000 });
    } catch (error) {
      throw new Error(`Cancel UI error: ${apiErrors.join(" | ")} :: ${String(error)}`);
    }

    expect(await g01Count("select status='CANCELLED' n from orders.product_orders where id=$1", [orderId])).toBe(1);
    expect(await g01Count("select count(*)::int n from inventory.commitments where source_reference=$1 and state='ACTIVE'", [`order:${orderId}`])).toBe(0);
    expect(await g01Count("select count(*)::int n from inventory.commitments where source_reference=$1 and state='RELEASED'", [`order:${orderId}`])).toBe(1);
    expect(await g01Count("select count(*)::int n from orders.order_transitions where \"orderId\"=$1 and \"toStatus\"='CANCELLED'", [orderId])).toBe(1);
    await page.reload();
    await page.goto("/inventario");
    await page.getByRole("button", { name: "Más opciones de inventario" }).click();
    await page.getByRole("button", { name: "Pedidos" }).click();
    await expect(page.locator(".ord-row").filter({ hasText: orderId.slice(0, 8) }).locator(".ord-badge").filter({ hasText: "Cancelado" })).toBeVisible();
    await page.screenshot({ path: info.outputPath("CANCELLED.png"), fullPage: true });
    void g01Scalar;
  });
});
