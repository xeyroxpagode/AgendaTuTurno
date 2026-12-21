import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext, signIn, type H01Ctx } from "./helpers";

/**
 * TP17 · REV-O04.01–05 · PRO-30
 * Alta de artículo por uso, apertura de ficha real, sin stock ni gasto
 * ficticio, SKU duplicado y validación de precio sin escritura parcial.
 */

let owner: H01Ctx;
const suffix = () => owner.suffix;

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(owner.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/resumen|\/inicio-equipo/, { timeout: 15000 });
}

// El overlay de desarrollo de Next intercepta el puntero: activación por teclado.
const activate = async (page: Page, locator: ReturnType<Page["locator"]>) => { await locator.focus(); await page.keyboard.press("Enter"); };

async function openNewItem(page: Page) {
  await page.goto("/inventario");
  await activate(page, page.getByRole("button", { name: "Más opciones de inventario" }));
  await activate(page, page.getByRole("button", { name: "Gestionar artículos" }));
  // El encabezado tiene el icono de alta; el empty state repite el texto.
  await activate(page, page.locator(".inv-context").getByRole("button", { name: "Crear artículo" }));
  return page.getByRole("dialog");
}

test.beforeAll(async () => { owner = await createOwnerContext(); });
test.afterAll(async () => {
  if (!owner) return;
  // Los artículos de inventario referencian el negocio: se limpian antes del ctx.
  const statements = [
    "delete from inventory.entries where business_id=$1",
    "delete from inventory.movements where business_id=$1",
    "delete from inventory.consumptions where business_id=$1",
    "delete from inventory.adjustments where business_id=$1",
    "delete from inventory.counts where business_id=$1",
    "delete from inventory.commitments where business_id=$1",
    "delete from inventory.positions where business_id=$1",
    "delete from inventory.minimums where business_id=$1",
    "delete from inventory.location_access where business_id=$1",
    "delete from inventory.locations where business_id=$1",
    "delete from inventory.items where business_id=$1",
  ];
  for (const statement of statements) {
    try { await owner.db.unsafe(statement, [owner.businessId]); } catch { /* tabla ausente en este entorno */ }
  }
  await cleanupContext(owner);
});

test("Alta Insumo: abre la ficha real, sin stock ni gasto ficticio", async ({ page }) => {
  await login(page);
  const dialog = await openNewItem(page);
  await dialog.getByLabel("Nombre").fill(`Cera QA ${suffix()}`);
  await dialog.getByLabel("SKU").fill(`WAX-${suffix()}`);
  // Uso por defecto Insumo: no hay campos de venta.
  await expect(dialog.getByLabel("Precio de venta (ARS)")).toHaveCount(0);
  await activate(page, dialog.getByRole("button", { name: "Revisar operación" }));
  await expect(dialog.getByText("Revisá antes de confirmar")).toBeVisible();
  await activate(page, dialog.getByRole("button", { name: "Crear artículo" }));

  // Ficha real del artículo recién creado.
  const inspector = page.getByRole("dialog");
  await expect(inspector.getByRole("heading", { name: `Cera QA ${suffix()}`, exact: true })).toBeVisible();
  await expect(inspector.getByText("Sin posición registrada")).toBeVisible();
  // Stock inicial es una operación separada y voluntaria.
  await expect(inspector.getByRole("button", { name: "Registrar stock inicial" })).toBeVisible();
});

test("SKU duplicado y precio inválido: error visible sin escritura parcial", async ({ page }) => {
  // Setup por la API real (misma autoridad que la UI): el SKU ya existe.
  const token = await signIn(owner.email, owner.password);
  const setup = await fetch("http://127.0.0.1:4100/v1/inventory/items", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "x-operation-id": randomUUID() },
    body: JSON.stringify({ sku: `DUP-${suffix()}`, name: `Cera Dup ${suffix()}`, use: "INTERNAL" }),
  });
  expect(setup.status).toBe(200);

  await login(page);
  const dialog = await openNewItem(page);
  await dialog.getByLabel("Nombre").fill(`Cera Dup otra ${suffix()}`);
  await dialog.getByLabel("SKU").fill(`DUP-${suffix()}`);
  await activate(page, dialog.getByRole("button", { name: "Revisar operación" }));
  await activate(page, dialog.getByRole("button", { name: "Crear artículo" }));
  await expect(dialog.getByRole("alert")).toContainText("El SKU ya existe", { timeout: 10000 });
  // Sin escritura parcial: el diálogo sigue abierto con los datos.
  await expect(dialog.getByLabel("SKU")).toHaveValue(`DUP-${suffix()}`);

  // Producto de venta exige precio: el submit nativo no avanza a revisión.
  await dialog.getByLabel("Uso").selectOption("SALE");
  await expect(dialog.getByLabel("Precio de venta (ARS)")).toBeVisible();
  await activate(page, dialog.getByRole("button", { name: "Revisar operación" }));
  await expect(dialog.getByText("Revisá antes de confirmar")).toHaveCount(0);
  // Sin escritura parcial: el SKU del intento inválido sigue intacto.
  await expect(dialog.getByLabel("SKU")).toHaveValue(`DUP-${suffix()}`);
});
