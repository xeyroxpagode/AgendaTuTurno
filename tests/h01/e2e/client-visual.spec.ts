import { test, expect } from "@playwright/test";

test.describe("Client Visual Capture", () => {
  test("Client - Login", async ({ page }) => {
    await page.goto("/cliente/ingresar");
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/client-login-desktop.png", fullPage: true });
  });

  test("Client - MFA Verification", async ({ page }) => {
    await page.goto("/cliente/ingresar");
    await page.getByLabel("Teléfono").fill("+5491155550001");
    await page.getByLabel("Contraseña").fill("YoungKingZ-Client-2026!");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await page.waitForURL(/\/cliente\/verificar/);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/client-mfa-desktop.png", fullPage: true });
  });

  test("Client - Login Mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/cliente/ingresar");
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/client-login-mobile.png", fullPage: true });
  });
});