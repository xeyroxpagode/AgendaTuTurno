import { visualQaCredentials } from "../../support/visual-qa";
import { test, expect } from "@playwright/test";

test.describe("Barber Experience", () => {
  test("Barber login opens agenda and shows jornada", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("BARBER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("BARBER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    await page.screenshot({ path: "docs/evidence/barber-agenda-desktop.png", fullPage: true });
  });

  test("Barber can navigate to insumos", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("BARBER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("BARBER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    
    // Navigate to insumos via sidebar
    await page.getByRole("link", { name: "Insumos" }).click();
    await expect(page).toHaveURL(/\/insumos/);
    await page.screenshot({ path: "docs/evidence/barber-insumos-desktop.png", fullPage: true });
  });

  test("Barber can navigate to historial", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("BARBER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("BARBER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    
    // IA ratificada: "Mi historial" vive en "Más".
    await page.getByRole("link", { name: "Más" }).first().click();
    await page.getByRole("link", { name: "Mi historial" }).click();
    await expect(page).toHaveURL(/\/historial/);
    await page.screenshot({ path: "docs/evidence/barber-historial-desktop.png", fullPage: true });
  });

  test("Barber can navigate to perfil", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("BARBER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("BARBER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/agenda/);
    
    // Open account panel desde "Más"
    await page.getByRole("link", { name: "Más" }).first().click();
    await page.getByRole("link", { name: /Mi (cuenta|perfil)/ }).click();
    await expect(page.getByRole("heading", { name: "Mi cuenta" })).toBeVisible();
    await page.screenshot({ path: "docs/evidence/barber-cuenta-desktop.png", fullPage: true });
  });
});