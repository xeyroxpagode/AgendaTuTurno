import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("/"); });

test("cerrar el hijo conserva lock y devuelve foco al padre", async ({ page }) => {
  await page.getByRole("button", { name: "Abrir superficie" }).click();
  await page.getByRole("button", { name: "Abrir anidada" }).click();
  await page.getByRole("button", { name: "Cerrar anidada", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Abrir anidada", exact: true })).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");
});

test("desmontaje simultáneo no deja scroll bloqueado", async ({ page }) => {
  await page.getByRole("button", { name: "Abrir superficie" }).click();
  await page.getByRole("button", { name: "Abrir anidada" }).click();
  await page.getByRole("button", { name: "Desmontar ambas" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");
  await expect(page.getByRole("button", { name: "Abrir superficie", exact: true })).toBeFocused();
});

test("restaura estilo original y reapertura conserva foco", async ({ page }) => {
  await page.evaluate(() => { document.body.style.overflow = "scroll"; });
  for (let count = 0; count < 3; count += 1) {
    await page.getByRole("button", { name: "Abrir superficie" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Abrir superficie", exact: true })).toBeFocused();
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("scroll");
  }
});
