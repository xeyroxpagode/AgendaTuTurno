import { defineConfig } from "@playwright/test";
import path from "node:path";

export default defineConfig({
  testDir: "./components", workers: 1, retries: 0,
  outputDir: "../../.tmp/ces-campaign-01/component-results",
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:5320", viewport: { width: 390, height: 844 }, trace: "retain-on-failure" },
  webServer: { command: "node scripts/ces-components-runtime.mjs", cwd: path.resolve(__dirname, "../.."), url: "http://127.0.0.1:5320", reuseExistingServer: false },
});
