import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: false,
  timeout: 30000,
  use: { ...devices["iPhone 13"], browserName: "chromium", channel: process.env.CI ? undefined : "msedge", baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  webServer: { command: "npm run start", url: "http://127.0.0.1:4173", reuseExistingServer: !process.env.CI, env: { PORT: "4173" } },
});
