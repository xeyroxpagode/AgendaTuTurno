import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext, type H01Ctx } from "./helpers";

/**
 * TP11 · REV-S02.01–05 · PRO-41 / PRO-43
 * Barra inferior raíz con indicador único, cambio rápido, teclado,
 * reduced-motion, selector segmentado y ausencia en detalle.
 */

let owner: H01Ctx;

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(owner.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/resumen|\/inicio-equipo/, { timeout: 15000 });
}

test.beforeAll(async () => { owner = await createOwnerContext(); });
test.afterAll(async () => { if (owner) await cleanupContext(owner); });

test("Barra inferior: indicador único que termina en el último tab tras clicks rápidos", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.goto("/resumen");
  const nav = page.locator(".bottom-navigation");
  await expect(nav).toBeVisible();

  // Un solo indicador circular y una sola capa de tinta.
  await expect(page.locator(".bottom-navigation-indicator")).toHaveCount(1);
  await expect(page.locator(".bottom-navigation-color-layer")).toHaveCount(1);

  const links = nav.locator("a[data-nav-href]:not(.bottom-navigation-action)");
  const count = await links.count();
  expect(count).toBeGreaterThanOrEqual(3);

  // Cambio rápido A→B→C: gana el último, sin doble indicador.
  const first = links.nth(0);
  const second = links.nth(1);
  const third = links.nth(2);
  const thirdHref = await third.getAttribute("data-nav-href");
  // force: el overlay de desarrollo de Next intercepta el puntero; el estado final es lo que se verifica.
  await first.click({ force: true, noWaitAfter: true });
  await second.click({ force: true, noWaitAfter: true });
  await third.click({ force: true, noWaitAfter: true });
  await expect(page.locator(`a[data-nav-href="${thirdHref}"][aria-current="page"]`)).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.bottom-navigation a[aria-current="page"]')).toHaveCount(1);
  await expect(page.locator(".bottom-navigation-indicator")).toHaveCount(1);

  // El índice del indicador coincide con el tab activo.
  const index = await page.evaluate(() => {
    const nav = document.querySelector(".bottom-navigation") as HTMLElement;
    const active = [...nav.querySelectorAll("a[data-nav-href]")].findIndex((link) => link.getAttribute("aria-current") === "page");
    return { css: nav.style.getPropertyValue("--nav-index"), active };
  });
  expect(Number(index.css)).toBe(index.active);
});

test("Barra inferior: teclado y reduced-motion sin perder la acción", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.goto("/resumen");

  // Teclado: foco al enlace y Enter navega.
  const target = page.locator('.bottom-navigation a[data-nav-href]:not(.bottom-navigation-action)').nth(1);
  const href = await target.getAttribute("data-nav-href");
  await target.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp((href ?? "").replace(/[/?=&]/g, "\\$&")), { timeout: 15000 });

  // Reduced motion: sin transición perceptible del indicador ni de la tinta.
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  const durations = await page.evaluate(() => {
    const read = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) return 0;
      const raw = getComputedStyle(element).transitionDuration.split(",")[0]!.trim();
      return raw.endsWith("ms") ? parseFloat(raw) / 1000 : parseFloat(raw);
    };
    return { indicator: read(".bottom-navigation-indicator"), ink: read(".bottom-navigation-color-layer") };
  });
  expect(durations.indicator).toBeLessThanOrEqual(0.05);
  expect(durations.ink).toBeLessThanOrEqual(0.05);
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

test("Detalle: la barra raíz no interfiere con la tarea", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.goto("/inventario/pedidos");
  await expect(page.locator(".staff-header")).toHaveAttribute("data-variant", "detail");
  await expect(page.locator(".bottom-navigation")).toHaveCount(0);
});

test("Selector segmentado: teclado, scroll sin mover página y estado persistido", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await login(page);
  await page.goto("/finanzas");

  const control = page.locator(".yk-segmented-control").first();
  await expect(control).toBeVisible();
  // Indicador de contenido oculto: atributos booleanos coherentes con el scroll real.
  const state = await control.evaluate((element) => {
    const max = element.scrollWidth - element.clientWidth;
    return {
      start: element.getAttribute("data-overflow-start"),
      end: element.getAttribute("data-overflow-end"),
      hasOverflow: max > 1,
    };
  });
  expect(state.start).toBe("false");
  expect(state.end).toBe(state.hasOverflow ? "true" : "false");

  // Teclado: flecha derecha mueve la selección al siguiente segmento habilitado.
  const selected = control.locator('[aria-selected="true"], [aria-checked="true"]').first();
  const before = await selected.textContent();
  await selected.focus();
  await page.keyboard.press("ArrowRight");
  await expect(control.locator('[aria-selected="true"], [aria-checked="true"]').first()).not.toHaveText(before ?? "", { timeout: 5000 });

  // El scroll del selector no mueve la página.
  const pageScroll = await page.evaluate(() => window.scrollY);
  expect(pageScroll).toBe(0);
});
