import { defineConfig, devices } from "@playwright/test";

const port = process.env.PORT ?? "3000";
// A deployed site, for .github/workflows/smoke.yml.
const external = process.env.E2E_BASE_URL;
const baseURL = external || `http://localhost:${port}`;

// Runs against an existing `pnpm build`, or against E2E_BASE_URL without a local server.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The other tests send forms, which must never reach a deployed site.
  // Some of them also read .next while loading, which the smoke job does not have.
  testMatch: external ? "smoke.spec.ts" : undefined,
  grep: external ? /@smoke/ : undefined,
  reporter: external
    ? [["list"], ["github"]]
    : process.env.CI
      ? [["github"], ["html", { open: "never" }]]
      : "list",
  use: { baseURL, trace: external ? "off" : "on-first-retry" },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile", use: { ...devices["Pixel 7"] } },
    { name: "webkit-mobile", use: { ...devices["iPhone 15"] } },
  ],
  webServer: external
    ? undefined
    : {
        command: "pnpm start",
        url: baseURL,
        // Never test whatever else happens to listen on this port.
        reuseExistingServer: false,
        // The standalone server does not read .env.local. The keys are Cloudflare's public test keys.
        env: {
          APP_ENV: "test",
          SITE_URL: baseURL,
          PORT: port,
          HOSTNAME: "localhost",
          ALLOW_MOCK_WRITES: "true",
          NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
          TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
          CLIENT_IP_SOURCE: "none",
        },
      },
});
