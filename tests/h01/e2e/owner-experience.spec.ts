import { visualQaCredentials } from "../../support/visual-qa";
import { test, expect } from "@playwright/test";

test.describe("Owner Experience", () => {
  test("Owner login opens resumen", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    await page.screenshot({ path: "docs/evidence/owner-resumen-desktop.png", fullPage: true });
  });

  test("Owner can navigate to equipo", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    
    await page.getByRole("link", { name: "Equipo" }).click();
    await expect(page).toHaveURL(/\/team/);
    await page.screenshot({ path: "docs/evidence/owner-equipo-desktop.png", fullPage: true });
  });

  test("Owner can navigate to finanzas", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    
    await page.getByRole("link", { name: "Finanzas" }).click();
    await expect(page).toHaveURL(/\/finanzas/);
    await page.screenshot({ path: "docs/evidence/owner-finanzas-desktop.png", fullPage: true });
  });

  test("Owner can navigate to inventario", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    
    await page.getByRole("link", { name: "Inventario" }).click();
    await expect(page).toHaveURL(/\/inventario/);
    await page.screenshot({ path: "docs/evidence/owner-inventario-desktop.png", fullPage: true });
  });

  test("Owner can navigate to historial", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    
    await page.getByRole("link", { name: "Historial" }).click();
    await expect(page).toHaveURL(/\/historial/);
    await page.screenshot({ path: "docs/evidence/owner-historial-desktop.png", fullPage: true });
  });

  test("Owner can navigate to pedidos", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);

    // IA ratificada: los destinos no raíz viven en "Más".
    await page.getByRole("link", { name: "Más" }).first().click();
    await expect(page).toHaveURL(/\/mas/);
    await page.getByRole("link", { name: "Pedidos" }).click();
    await expect(page).toHaveURL(/\/inventario\/pedidos/);
    await page.screenshot({ path: "docs/evidence/owner-pedidos-desktop.png", fullPage: true });
  });

  test("Owner can navigate to cursos", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    
    // IA ratificada: los destinos no raíz viven en "Más".
    await page.getByRole("link", { name: "Más" }).first().click();
    await expect(page).toHaveURL(/\/mas/);
    await page.getByRole("link", { name: "Cursos" }).click();
    await expect(page).toHaveURL(/\/cursos/);
    await page.screenshot({ path: "docs/evidence/owner-cursos-desktop.png", fullPage: true });
  });

  test("Owner can navigate to clientes", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    
    // IA ratificada: los destinos no raíz viven en "Más".
    await page.getByRole("link", { name: "Más" }).first().click();
    await expect(page).toHaveURL(/\/mas/);
    await page.getByRole("link", { name: "Clientes" }).click();
    await expect(page).toHaveURL(/\/clients/);
    await page.screenshot({ path: "docs/evidence/owner-clientes-desktop.png", fullPage: true });
  });

  test("Owner can navigate to configuracion", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(visualQaCredentials("OWNER").identifier);
    await page.getByLabel("Contraseña", { exact: true }).fill(visualQaCredentials("OWNER").password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/resumen/);
    
    // IA ratificada: los destinos no raíz viven en "Más".
    await page.getByRole("link", { name: "Más" }).first().click();
    await expect(page).toHaveURL(/\/mas/);
    await page.getByRole("link", { name: "Mi cuenta" }).click();
    await expect(page.getByRole("heading", { name: "Mi cuenta" })).toBeVisible();
    await page.screenshot({ path: "docs/evidence/owner-cuenta-desktop.png", fullPage: true });
  });
});