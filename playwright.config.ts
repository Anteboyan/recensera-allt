import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  // Alla test delar samma lokala e-postlåda, så de körs ett i taget.
  workers: 1,
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // I CI testas den byggda sajten (CI kör pnpm build först), som på Vercel.
    command: process.env.CI ? "pnpm start" : "pnpm dev",
    port: 3000,
    reuseExistingServer: !process.env.CI,
  },
});
