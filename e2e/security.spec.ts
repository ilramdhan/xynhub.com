import { expect, test, type Page } from "@playwright/test";

// Set for a build with analytics, to the same value as at build time.
const ga = (...sources: string[]) => (process.env.NEXT_PUBLIC_GA_ID ? ` ${sources.join(" ")}` : "");
const tag = "https://www.googletagmanager.com";
const collect = "https://*.google-analytics.com";

// The build under test has an http SITE_URL, so HSTS and upgrade-insecure-requests are absent.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${ga(tag)}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${ga(tag, collect)}`,
  "font-src 'self'",
  `connect-src 'self'${ga(tag, collect, "https://*.google.com")}`,
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const HEADERS = {
  "content-security-policy": CSP,
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "cross-origin-opener-policy": "same-origin",
};

test("every kind of response has the security headers", async ({ page, request }) => {
  const html = await (await request.get("/id")).text();
  const script = /\/_next\/static\/[^"]+\.js/.exec(html)![0];
  const style = /\/_next\/static\/[^"]+\.css/.exec(html)![0];
  const font = /\/_next\/static\/[^"]+\.woff2/.exec(html)![0];
  const responses = [
    ["/", 307],
    ["/id", 200],
    ["/en/contact", 200],
    ["/id/missing", 404],
    ["/missing.txt", 404],
    ["/api/health", 200],
    ["/api/leads", 405],
    ["/api/missing", 404],
    [script, 200],
    [style, 200],
    [font, 200],
    ["/_next/static/missing.js", 404],
  ] as const;

  for (const [path, status] of responses) {
    const response = await page.request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(status);
    expect.soft(response.headers(), path).toMatchObject(HEADERS);
    expect.soft(response.headers(), path).not.toHaveProperty("strict-transport-security");
    expect.soft(response.headers(), path).not.toHaveProperty("content-security-policy-report-only");
  }

  // A refusal by a route handler, not by the framework.
  const refused = await request.post("/api/leads", { data: "x" });
  expect(refused.status()).toBe(415);
  expect(refused.headers()).toMatchObject(HEADERS);
});

/** Collects what the browser says about the policy. Call before the first navigation. */
async function watch(page: Page) {
  const violations: string[] = [];
  await page.exposeFunction("reportViolation", (text: string) => violations.push(text));
  await page.addInitScript(() => {
    // The policy of the Turnstile frame is Cloudflare's own.
    if (window !== window.top) return;
    document.addEventListener("securitypolicyviolation", (event) => {
      const { violatedDirective, blockedURI, sourceFile, lineNumber } = event;
      const source = `${sourceFile}:${lineNumber}`;
      void (window as unknown as { reportViolation: (text: string) => void }).reportViolation(
        `${location.pathname}: ${violatedDirective} blocked ${blockedURI} at ${source}`,
      );
    });
  });
  page.on("console", (message) => {
    // Messages from inside a cross-origin frame are not ours.
    const { url } = message.location();
    if (url.startsWith("https://challenges.cloudflare.com/cdn-cgi/")) return;
    if (/content.security.policy/i.test(message.text())) {
      violations.push(`console on ${page.url()}: ${message.text()}`);
    }
  });
  return violations;
}

test("the detector sees a violation", async ({ page }) => {
  const violations = await watch(page);
  await page.goto("/id");
  await page.evaluate(() => {
    document.body.append(Object.assign(new Image(), { src: "https://blocked.invalid/x.png" }));
  });
  await expect.poll(() => violations.join("\n")).toMatch(/img-src blocked https:\/\/blocked/);
  await expect.poll(() => violations.join("\n")).toMatch(/console on /);
});

// No network for the sweep. The real widget has its own tests below.
const stubTurnstile = (page: Page) =>
  page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.turnstile = { render: () => "widget", reset() {}, remove() {} };
        window[new URL(document.currentScript.src).searchParams.get("onload")]?.();`,
    }),
  );

for (const locale of ["id", "en"]) {
  test(`no page breaks the policy, ${locale}`, async ({ page }) => {
    test.slow();
    const violations = await watch(page);
    await stubTurnstile(page);
    // Every page that the site links to, so new content is covered too.
    const paths = [
      `/${locale}`,
      `/${locale}/dev/ui`,
      `/${locale}/dev/motion`,
      `/${locale}/missing`,
    ];
    const seen = new Set(paths);
    for (const path of paths) {
      const response = await page.goto(path);
      expect(response!.status(), path).toBe(path.endsWith("/missing") ? 404 : 200);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      // Scrolls through, so that what loads near the screen loads.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += innerHeight) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
      });
      await page.waitForLoadState("networkidle");
      const links = await page
        .locator("a[href^='/']")
        .evaluateAll((all) => all.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
      for (const link of links) {
        if (link.startsWith(`/${locale}/`) && !seen.has(link)) {
          seen.add(link);
          paths.push(link);
        }
      }
    }
    for (const kind of ["services/", "work/", "insights/", "legal/"]) {
      expect(
        paths.some((path) => path.startsWith(`/${locale}/${kind}`)),
        kind,
      ).toBe(true);
    }
    expect(violations).toEqual([]);
  });
}

// The real widget with Cloudflare's test key. The API is answered here, so the shared rate limit
// of the server is not used up. forms.spec.ts sends through the real route.
for (const [endpoint, path, submit] of [
  ["leads", "/id/contact", "Kirim Kebutuhan Proyek"],
  ["waitlist", "/id/ecosystem", "Gabung Waitlist"],
] as const) {
  test(`Turnstile gives the ${endpoint} form a token within the policy`, async ({ page }) => {
    test.slow();
    const violations = await watch(page);
    let token: unknown;
    await page.route(`**/api/${endpoint}`, (route) => {
      token = route.request().postDataJSON().turnstileToken;
      return route.fulfill({ status: 503 });
    });
    await page.goto(path);
    await expect(page.getByRole("button", { name: submit })).toBeEnabled();
    await page.locator("main [name=email]").fill("budi@contoh.com");
    if (endpoint === "leads") {
      await page.locator("main [name=name]").fill("Budi Santoso");
      await page.getByRole("combobox", { name: /Layanan yang dibutuhkan/ }).click();
      await page.getByRole("option", { name: "Konsultasi IT dan strategi teknologi" }).click();
      await page.locator("main [name=message]").fill("Kami perlu sistem perawatan mesin.");
    } else {
      await page.locator("main [name=product]").selectOption("xyn-erp");
    }
    await page.getByRole("checkbox").click();
    // The form waits a few seconds for the token. A slow network gets another try.
    await expect(async () => {
      await page.getByRole("button", { name: submit }).click();
      await expect.poll(() => token, { timeout: 6000 }).toBeTruthy();
    }).toPass({ timeout: 30_000 });
    expect(violations).toEqual([]);
  });
}

test("the theme changes and is kept within the policy", async ({ page }) => {
  const violations = await watch(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/id");
  await page.getByRole("button", { name: "Aktifkan tema gelap" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.getByRole("button", { name: "Aktifkan tema terang" })).toBeVisible();
  expect(violations).toEqual([]);
});

test("DM Sans loads within the policy", async ({ page }) => {
  const violations = await watch(page);
  await page.goto("/id");
  await expect
    .poll(() =>
      page.evaluate(async () => {
        await document.fonts.ready;
        return [...document.fonts].some(
          ({ family, status }) =>
            /DM.?Sans/.test(family) && !family.includes("Fallback") && status === "loaded",
        );
      }),
    )
    .toBe(true);
  expect(violations).toEqual([]);
});

test("a page cannot be framed", async ({ page }) => {
  const messages: string[] = [];
  page.on("console", (message) => messages.push(message.text()));
  // Same origin and without a policy of its own, so only frame-ancestors can refuse.
  await page.route("**/framer.html", (route) =>
    route.fulfill({ contentType: "text/html", body: '<iframe src="/id"></iframe>' }),
  );
  await page.goto("/framer.html");
  await expect.poll(() => messages.join("\n")).toContain("frame-ancestors");
  await expect(page.frameLocator("iframe").locator("main")).toHaveCount(0);
});
