import { test, expect } from "@playwright/test";

test.describe("Barber Experience", () => {
  test("Barber login opens agenda and shows jornada", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill("barber@youngkingz.local");
    await page.getByLabel("Contraseña").fill("YoungKingZ-Barber-2026!");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    await page.screenshot({ path: "docs/evidence/barber-agenda-desktop.png", fullPage: true });
  });

  test("Barber can navigate to insumos", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill("barber@youngkingz.local");
    await page.getByLabel("Contraseña").fill("YoungKingZ-Barber-2026!");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    
    // Navigate to insumos via sidebar
    await page.getByRole("link", { name: "Insumos" }).click();
    await expect(page).toHaveURL(/\/insumos/);
    await page.screenshot({ path: "docs/evidence/barber-insumos-desktop.png", fullPage: true });
  });

  test("Barber can navigate to historial", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill("barber@youngkingz.local");
    await page.getByLabel("Contraseña").fill("YoungKingZ-Barber-2026!");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    
    // Navigate to historial via sidebar
    await page.getByRole("link", { name: "Historial" }).click();
    await expect(page).toHaveURL(/\/attendance/);
    await page.screenshot({ path: "docs/evidence/barber-historial-desktop.png", fullPage: true });
  });

  test("Barber can navigate to perfil", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill("barber@youngkingz.local");
    await page.getByLabel("Contraseña").fill("YoungKingZ-Barber-2026!");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    
    // Open account panel
    await page.getByRole("link", { name: "Mi cuenta" }).click();
    await expect(page.getByRole("heading", { name: "Mi cuenta" })).toBeVisible();
    await page.screenshot({ path: "docs/evidence/barber-cuenta-desktop.png", fullPage: true });
  });
});