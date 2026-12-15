import { defineConfig, devices } from "@playwright/test";

const PORT = 3000;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Against a deployed URL (E2E_BASE_URL) no local server is started.
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: process.env.CI ? "npm run build && npm run start" : "npm run dev",
        port: PORT,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        env: {
          // Throwaway values so the app boots in E2E; real ones come from .env / CI secrets.
          AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-only-secret-never-used-in-production",
          AUTH_TRUST_HOST: "true",
        },
      },
});
