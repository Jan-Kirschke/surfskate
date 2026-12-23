import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: false,
  workers: 2,
  timeout: 30000,
  use: { ...devices["iPhone 13"], baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { browserName: "chromium", channel: process.env.CI ? undefined : "msedge" } },
    { name: "webkit", use: { browserName: "webkit" }, testMatch: ["mobile.spec.ts", "tour-form.spec.ts"] },
  ],
  webServer: { command: "npm run start", url: "http://127.0.0.1:4173", reuseExistingServer: !process.env.CI, env: { PORT: "4173" } },
});
