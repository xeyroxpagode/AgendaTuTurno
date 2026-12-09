import { expect, test } from "@playwright/test";

/**
 * CES · Primitivas productivas reales.
 * Monta los exports de @youngkingz/ui en un harness aislado (sin backend) y
 * comprueba el DOM real, las interacciones y los estilos canónicos.
 * No certifica integración API/DB: esa cobertura es de los E2E de tests/h03.
 */
test.describe("CES componentes productivos (F04–F12)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/primitives");
    await expect(page.getByRole("heading", { name: "Fixture CES · primitivas reales" })).toBeVisible();
  });

  test("Toggle: cambia estado y expone aria-checked real", async ({ page }) => {
    const toggle = page.getByRole("switch", { name: "Disponibilidad pública" });
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("toggle-state")).toHaveText("true");
  });

  test("FilterControl: selección refleja el valor controlado", async ({ page }) => {
    const chip = page.locator(".yk-filter-chip").filter({ hasText: "Ausentes" });
    await chip.click();
    await expect(page.getByTestId("filter-state")).toHaveText("NO_SHOW");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
  });

  test("EntitySelector: radiogroup accesible con opciones y subtítulo", async ({ page }) => {
    const group = page.getByRole("radiogroup", { name: "Seleccionar cliente" });
    await expect(group).toBeVisible();
    await expect(group.getByRole("radio", { name: /Ana Pérez/ })).toBeVisible();
    await group.getByRole("radio", { name: /Ana Pérez/ }).click();
    await expect(page.getByTestId("entity-state")).toHaveText("c1");
  });

  test("SelectionRow: aria-pressed y EntityRow con Badge", async ({ page }) => {
    await page.locator(".yk-selection-row").click();
    await expect(page.getByTestId("selection-state")).toHaveText("true");
    await expect(page.getByText("Pomada mate")).toBeVisible();
    await expect(page.getByText("Disponible")).toBeVisible();
  });

  test("Amount, Quantity y Metric: jerarquía y estilos canónicos", async ({ page }) => {
    await expect(page.getByText("1500,00 ARS").first()).toBeVisible();
    await expect(page.getByText("un", { exact: true })).toBeVisible();
    const metric = page.getByRole("status", { name: "Cobrado" });
    await expect(metric).toBeVisible();
    const color = await metric.locator(".yk-metric-value").evaluate((el) => getComputedStyle(el).color);
    expect(color).toBe("rgb(95, 201, 138)"); // token --ok
  });

  test("DetailGroup y Timeline: semántica de lista y secuencia", async ({ page }) => {
    await expect(page.getByText("Datos", { exact: true })).toBeVisible();
    await expect(page.locator("ol.yk-timeline")).toBeVisible();
    await expect(page.getByText("Llegada registrada")).toBeVisible();
  });

  test("BottomSheet: delega en ModalSurface con diálogo accesible", async ({ page }) => {
    await page.getByRole("button", { name: "Abrir sheet" }).click();
    const dialog = page.getByRole("dialog", { name: "Hoja de prueba" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("DatePicker, TimeSlot y AgendaRow: scheduling y estado localizado", async ({ page }) => {
    await expect(page.locator('input[type="date"]')).toHaveValue("2026-12-08");
    await page.locator(".yk-time-slot").click();
    await expect(page.getByTestId("slot-state")).toHaveText("11:00");
    await expect(page.locator(".yk-agenda-row .yk-pill")).toContainText("Confirmada");
    await expect(page.getByText("CONFIRMED", { exact: true })).toHaveCount(0);
  });

  test("PaymentSummary y PaymentMethodSelector: importes y medio accesible", async ({ page }) => {
    await expect(page.getByText("1500,00 ARS").first()).toBeVisible();
    await page.getByRole("radio", { name: "Efectivo" }).click();
    await expect(page.getByTestId("payment-state")).toHaveText("cash");
  });

  test("F11/F12: estados y componentes comerciales con CSS", async ({ page }) => {
    await expect(page.getByText("Cargando jornada…")).toBeVisible();
    await expect(page.locator(".yk-booking-ticket")).toBeVisible();
    await expect(page.getByText("Corte degradado")).toBeVisible();
    await expect(page.getByText("Oferta publicada")).toBeVisible();
    const section = page.getByText("Servicios", { exact: true }).first();
    await expect(section).toBeVisible();
  });

  test("Targets táctiles >= 44px en todos los componentes", async ({ page }) => {
    const small = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll<HTMLElement>("button, [role=switch], input[type=date]"));
      return nodes
        .map((el) => ({ label: el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 24) || el.tagName, h: el.getBoundingClientRect().height }))
        .filter((item) => item.h > 0 && item.h < 44);
    });
    expect(small, `Controles bajo 44px: ${JSON.stringify(small)}`).toEqual([]);
  });
});
