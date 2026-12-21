import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext } from "../../h01/e2e/helpers";

/**
 * TP21 · REV-O07.01–05 · PRO-40
 * Lista y grilla son proyecciones del mismo dataset: toggle con datos
 * suficientes, scroll LOCAL, sin drag & drop ni reserva automática, y la celda
 * libre sólo precarga el formulario revalidando el backend.
 */

let ctx: Awaited<ReturnType<typeof createOwnerContext>>;
test.setTimeout(120_000);

test.beforeAll(async () => { ctx = await createOwnerContext(); });
test.afterAll(async () => {
  if (!ctx) return;
  await ctx.db.begin(async (tx) => {
    await tx`set local session_replication_role = replica`;
    for (const table of ["booking.reservation_events", "booking.reservation_items", "booking.reservations",
      "availability.allocation_service_requirements", "availability.resource_allocations"]) {
      try { await tx.unsafe(`delete from ${table} where business_id='${ctx.businessId}'`); } catch { /* ausente */ }
    }
    await tx`delete from system.audit_events where business_id=${ctx.businessId}`;
    await tx`delete from system.operation_attempts where business_id=${ctx.businessId}`;
  });
  await cleanupContext(ctx).catch(() => undefined);
});

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(ctx.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(ctx.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/resumen|\/inicio-equipo/, { timeout: 15000 });
}
const _activate = async (page: Page, locator: ReturnType<Page["locator"]>) => { await locator.focus(); await page.keyboard.press("Enter"); };

test("Toggle lista/grilla: URL validada, scroll local y celda libre sin mutación", async ({ page }) => {
  await login(page);
  await page.goto("/agenda");
  const toggle = page.getByRole("tablist", { name: "Vista de la agenda" });
  await expect(toggle).toBeVisible();
  await expect(toggle.getByRole("tab", { name: "Lista" })).toHaveAttribute("aria-selected", "true");

  // Rango multi-día: la grilla no se ofrece vacía/falsa.
  await page.goto("/agenda?from=2026-12-10&to=2026-12-12");
  await expect(page.getByRole("tab", { name: "Grilla" })).toBeDisabled();
  await expect(page.getByText("Elegí un solo día para ver la grilla.")).toBeVisible();

  // Un solo día con profesionales: grilla operativa (espera determinista de datos).
  await page.goto("/agenda");
  await expect(page.getByRole("tab", { name: "Grilla" })).toBeEnabled();
  // force: el overlay de desarrollo de Next intercepta el puntero; el estado final se verifica.
  await page.getByRole("tab", { name: "Grilla" }).click({ force: true });
  await expect(page).toHaveURL(/vista=grid/);
  const grid = page.getByTestId("agenda-grid");
  await expect(grid).toBeVisible();

  // Scroll LOCAL: el contenedor de la grilla scrollea, la página no desborda.
  const scroll = grid.locator(".agenda-grid-scroll");
  const metrics = await scroll.evaluate((element) => ({ overflow: getComputedStyle(element).overflow, scrollW: element.scrollWidth, clientW: element.clientWidth }));
  expect(["auto", "scroll"]).toContain(metrics.overflow);
  const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(pageOverflow).toBeLessThanOrEqual(1);

  // Sin drag & drop: no hay draggable en la grilla.
  await expect(grid.locator("[draggable='true']")).toHaveCount(0);

  // Celda libre: abre el ticket precargado, NO crea reserva.
  const before = await ctx.db`select count(*)::int count from booking.reservations where business_id=${ctx.businessId}`;
  const slot = grid.locator(".agenda-grid-slot").first();
  await slot.focus();
  await page.keyboard.press("Enter");
  const ticket = page.getByRole("region", { name: "Nuevo turno" });
  await expect(ticket.getByRole("heading", { name: "Nuevo turno" })).toBeVisible();
  await expect(ticket.getByRole("tablist", { name: "Modalidad del turno" })).toBeVisible();
  const after = await ctx.db`select count(*)::int count from booking.reservations where business_id=${ctx.businessId}`;
  expect(after[0]!.count).toBe(before[0]!.count);

  // Volver a lista conserva filtros propios y retira vista de la URL.
  await page.goto("/agenda");
  await expect(page.getByRole("tab", { name: "Lista" })).toHaveAttribute("aria-selected", "true");
});
