import { test } from "@playwright/test";
import { visualQaCredentials } from "../../support/visual-qa";

test.describe("Client Visual Capture", () => {
  test("Client - Login", async ({ page }, info) => {
    await page.goto("/cliente/ingresar");
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("client-login-desktop.png"), fullPage: true });
  });

  test("Client - MFA Verification", async ({ page }, info) => {
    const { identifier, password } = visualQaCredentials("CLIENT");
    await page.goto("/cliente/ingresar");
    await page.getByLabel("Teléfono").fill(identifier);
    await page.getByLabel("Contraseña").fill(password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await page.waitForURL(/\/cliente\/verificar/);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("client-mfa-desktop.png"), fullPage: true });
  });

  test("Client - Login Mobile", async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/cliente/ingresar");
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("client-login-mobile.png"), fullPage: true });
  });
});