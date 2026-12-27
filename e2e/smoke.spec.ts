import { expect, test } from "@playwright/test";

// Also runs from main against every deployment, production included. So nothing here may have a side
// effect or depend on copy, which a pull request can change.

const tag = "@smoke";
const production = process.env.E2E_APP_ENV === "production";

// https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation
const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

/**
 * Plain fetch without redirects, so the secret only reaches the tested host. Playwright's
 * extraHTTPHeaders go to every host, and its request errors print the headers.
 */
const send = (
  url: string,
  { headers, ...init }: RequestInit & { headers?: Record<string, string> } = {},
) =>
  fetch(url, {
    ...init,
    redirect: "manual",
    headers: { ...(secret && { "x-vercel-protection-bypass": secret }), ...headers },
  });

for (const locale of ["id", "en"]) {
  test(`/${locale} renders within the policy`, { tag }, async ({ page, context, baseURL }) => {
    if (secret) {
      // The browser gets a cookie for this host instead of the secret. An unprotected domain may
      // send none. If one was needed, the page below does not render.
      const response = await send(baseURL!, { headers: { "x-vercel-set-bypass-cookie": "true" } });
      const cookies = response.headers.getSetCookie().map((line) => {
        const [, name, value] = /^([^=]+)=([^;]*)/.exec(line)!;
        return { name: name!, value: value!, url: baseURL! };
      });
      await context.addCookies(cookies);
      // The toolbar of Vercel on previews is not in our policy.
      await page.setExtraHTTPHeaders({ "x-vercel-skip-toolbar": "1" });
    }
    const problems: string[] = [];
    page.on("response", (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    page.on("console", (message) => {
      if (/content.security.policy/i.test(message.text())) problems.push(message.text());
    });

    const response = await page.goto(`/${locale}`);

    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Tailwind's reset removes the browser's default body margin.
    await expect(page.locator("body")).toHaveCSS("margin", "0px");
    await page.waitForLoadState("networkidle");
    expect(problems).toEqual([]);
  });
}

test("the health check answers", { tag }, async ({ baseURL }) => {
  const response = await send(`${baseURL}/api/health`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("pages have the security headers", { tag }, async ({ baseURL }) => {
  // security.spec.ts compares the whole policy.
  const { headers } = await send(`${baseURL}/id`);
  expect(headers.get("content-security-policy")).toMatch(
    /^default-src 'self'; .*frame-ancestors 'none'/,
  );
  expect(headers.get("x-content-type-options")).toBe("nosniff");
  expect(headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  expect(headers.get("permissions-policy")).toBe("camera=(), microphone=(), geolocation=()");
  expect(headers.get("cross-origin-opener-policy")).toBe("same-origin");
  if (baseURL!.startsWith("https:")) {
    expect(headers.get("strict-transport-security")).toMatch(/^max-age=63072000/);
    // Vercel adds HSTS by itself. This part only comes from a build with an https SITE_URL.
    expect(headers.get("content-security-policy")).toContain("upgrade-insecure-requests");
  }
});

test("only production is indexable and hides the dev pages", { tag }, async ({ baseURL }) => {
  const page = await send(`${baseURL}/id`);
  expect(page.status).toBe(200);
  const robots = /<meta name="robots" content="([^"]*)"/.exec(await page.text())?.[1];
  expect(robots).toBe(production ? undefined : "noindex, nofollow");
  // Vercel itself adds noindex to production on its generated URLs.
  if (production && !new URL(baseURL!).hostname.endsWith(".vercel.app")) {
    expect(page.headers.get("x-robots-tag") ?? "").not.toContain("noindex");
  }
  const robotsTxt = await (await send(`${baseURL}/robots.txt`)).text();
  expect(robotsTxt).not.toContain("Disallow");
  expect(robotsTxt.includes("Sitemap:")).toBe(production);
  expect((await send(`${baseURL}/id/dev/ui`)).status).toBe(production ? 404 : 200);
});

// Refused before the rate limit is counted. The empty body could not become a lead either way.
test("a form refuses another origin", { tag }, async ({ baseURL }) => {
  const response = await send(`${baseURL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://other.invalid" },
    body: "{}",
  });
  expect(response.status).toBe(403);
  expect(await response.json()).toMatchObject({ code: "origin_not_allowed" });
});
