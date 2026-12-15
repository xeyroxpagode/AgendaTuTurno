import { test, expect } from "@playwright/test";
import { visualQaCredentials } from "../../support/visual-qa";

test("Reception login opens the Staff agenda", async ({ page }, info) => {
  const { identifier, password } = visualQaCredentials("RECEPTIONIST");
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(identifier);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/agenda");
  await expect(page.getByRole("heading", { name: "Agenda", exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("reception-login-landing.png"), fullPage: true });
});
