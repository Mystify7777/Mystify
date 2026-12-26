import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3412";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.mjs",
  timeout: 90000,
  expect: { timeout: 10000 },
  workers: 1,
  use: {
    actionTimeout: 12000,
    baseURL,
    reducedMotion: "reduce",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: process.env.CHROME_CHANNEL
      ? { channel: process.env.CHROME_CHANNEL }
      : {},
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3412",
    url: baseURL,
    reuseExistingServer: false,
    env: {
      CONTACT_DELIVERY: "webhook",
      CONTACT_WEBHOOK_URL: "https://example.invalid/contact",
      INSIGHTS_ENABLED: "false",
    },
  },
});
