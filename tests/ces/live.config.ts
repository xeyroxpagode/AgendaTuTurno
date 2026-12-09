import { defineConfig } from "@playwright/test";
import base from "../../playwright.config";

// Misma suite, oráculos y backend; solo cambia la presentación del navegador.
export default defineConfig({
  ...base,
  testDir: "..",
  outputDir: "../../.tmp/ces-campaign-01/r02-live-results",
  use: {
    ...base.use,
    headless: false,
    launchOptions: { slowMo: 350 },
    // No guardar credenciales de login ni headers autenticados en traces.
    trace: "off",
  },
});
