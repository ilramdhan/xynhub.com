import { defineConfig, devices } from "@playwright/test";

const port = process.env.PORT ?? "3000";
const baseURL = `http://localhost:${port}`;

// Runs against an existing `pnpm build`.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile", use: { ...devices["Pixel 7"] } },
    { name: "webkit-mobile", use: { ...devices["iPhone 15"] } },
  ],
  webServer: {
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
