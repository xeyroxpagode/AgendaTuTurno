import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("/"); });

test("un único tab stop; flechas omiten opciones deshabilitadas", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Existencias" });
  await expect(group.getByRole("radio", { name: "Productos" })).toHaveAttribute("tabindex", "0");
  await expect(group.getByRole("radio", { name: "Insumos" })).toHaveAttribute("tabindex", "-1");
  await group.getByRole("radio", { name: "Productos" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "Insumos" })).toBeFocused();
  await expect(group.getByRole("radio", { name: "Insumos" })).toBeChecked();
});

test("una selección removida no deja indicador fantasma ni inventa un valor", async ({ page }) => {
  await page.getByRole("button", { name: "Alternar opción" }).click();
  await expect(page.getByRole("radiogroup", { name: "Existencias" }).locator(".yk-segment-thumb")).toHaveCount(0);
  await expect(page.getByTestId("value")).toHaveText("products");
  await expect(page.getByRole("radio", { name: "Insumos" })).toHaveAttribute("tabindex", "0");
});

test("Escape y foco de retorno del diálogo productivo", async ({ page }) => {
  await page.getByRole("button", { name: "Abrir superficie" }).click();
  await expect(page.getByRole("dialog", { name: "Superficie temporal", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Abrir superficie" })).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");
});

test("valor controlado rechazado y conjunto vacío no inventan selección", async ({ page }) => {
  await page.getByRole("button", { name: "Rechazar cambios" }).click();
  await page.getByRole("radio", { name: "Insumos", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Productos", exact: true })).toBeChecked();
  await expect(page.getByTestId("value")).toHaveText("products");
  await page.getByRole("button", { name: "Vaciar opciones" }).click();
  await expect(page.getByRole("radiogroup", { name: "Existencias" }).getByRole("radio")).toHaveCount(0);
  await expect(page.getByRole("radiogroup", { name: "Existencias" }).locator(".yk-segment-thumb")).toHaveCount(0);
});

test("tabs, panel y borrador permanecen sincronizados sin remount", async ({ page }) => {
  await page.getByRole("textbox", { name: "Borrador conservado" }).fill("Trabajo en curso");
  await page.getByRole("tab", { name: "Actividad", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: "Actividad", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Atención", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Borrador conservado" })).toHaveValue("Trabajo en curso");
  await expect(page.getByRole("tab", { name: "Atención", exact: true })).toHaveAttribute("aria-controls", "attention");
  await expect(page.getByRole("tabpanel", { name: "Atención", exact: true })).toHaveAttribute("aria-labelledby", "attention-tab");
});

test("activación manual desplaza foco sin seleccionar hasta Enter", async ({ page }) => {
  await page.getByRole("button", { name: "Activación manual" }).click();
  await page.getByRole("tab", { name: "Atención", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Actividad", exact: true })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Atención", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tab", { name: "Actividad", exact: true })).toHaveAttribute("aria-selected", "true");
});

for (const width of [320, 360, 390, 430, 768, 1280, 1440]) {
  test(`etiquetas extensas sin overflow de página y foco alcanzable · ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const last = page.getByRole("radio", { name: "Última opción con una etiqueta extensa y contexto" });
    await last.focus();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const reachable = await last.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const viewport = element.closest(".yk-segmented-control")!.getBoundingClientRect();
      return box.right <= viewport.right + 1 && box.right > viewport.left;
    });
    expect(reachable).toBe(true);
  });
}

test("alternancia rápida y reduced motion cancelan la transición sin retrasar panel", async ({ page }) => {
  await page.getByRole("tab", { name: "Actividad", exact: true }).click();
  await page.getByRole("tab", { name: "Atención", exact: true }).click();
  await page.getByRole("tab", { name: "Actividad", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: "Actividad", exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => page.getByTestId("panels").evaluate((element) => element.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
  await page.getByRole("tab", { name: "Atención", exact: true }).click();
  expect(await page.getByTestId("panels").evaluate((element) => element.getAnimations().length)).toBe(0);
});
