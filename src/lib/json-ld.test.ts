import { expect, test, vi } from "vitest";

// Vitest cannot resolve the `next/navigation` import inside next-intl.
vi.mock("@/i18n/navigation", () => ({ getPathname: vi.fn() }));

test("content cannot close the script element", async () => {
  vi.stubEnv("APP_ENV", "test");
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "key");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
  vi.stubEnv("CLIENT_IP_SOURCE", "none");
  const { serialize } = await import("./json-ld");

  const name = "</script><script>alert(1)</script><!--";
  const json = serialize({ "@type": "Service", name });
  expect(json).not.toContain("<");
  expect(JSON.parse(json).name).toBe(name);
});
