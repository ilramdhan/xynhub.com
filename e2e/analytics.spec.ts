import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Fixed at build time, so the tests need the value that the build had.
const id = process.env.NEXT_PUBLIC_GA_ID;
const GOOGLE = /^https?:\/\/([^/]+\.)?(google|googletagmanager|google-analytics|doubleclick)\./;

/** Answers every request to Google here, and returns them. The stub sets a cookie like gtag.js. */
async function google(page: Page) {
  const requests: string[] = [];
  await page.context().route(GOOGLE, (route) => {
    requests.push(route.request().url());
    return route.fulfill({
      contentType: "text/javascript",
      body: `document.cookie = "_ga=1; path=/"; document.cookie = "_ga_TEST=1; path=/";`,
    });
  });
  return requests;
}

const banner = (page: Page) => page.getByRole("region", { name: "Persetujuan analitik" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const allow = (page: Page) => button(page, "Izinkan analitik");
const decline = (page: Page) => button(page, "Tolak analitik");
const settings = (page: Page) => button(page, "Pengaturan analitik");

/** What the site told gtag, as `[command, name, ...]`. */
const layer = (page: Page) =>
  page.evaluate(() =>
    (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>)),
  );
const events = async (page: Page) => (await layer(page)).filter(([command]) => command === "event");

const cookies = async (page: Page) =>
  (await page.context().cookies()).filter(({ name }) => name.startsWith("_ga"));

/** A client-side page change. */
async function toAbout(page: Page) {
  await page.getByRole("contentinfo").getByRole("link", { name: "Tentang" }).click();
  await expect(page).toHaveURL(/\/id\/about$/);
}

test("without an ID there is no banner, no button and no request to Google", async ({ page }) => {
  test.skip(!!id, "this build has an ID");
  const requests = await google(page);
  await page.goto("/id");
  await page.waitForLoadState("networkidle");
  await toAbout(page);
  await expect(banner(page)).toHaveCount(0);
  await expect(settings(page)).toHaveCount(0);
  expect(requests).toEqual([]);
});

test.describe("with an ID", () => {
  test.skip(!id, "this build has no ID");

  test("nothing goes to Google before a choice", async ({ page }) => {
    const requests = await google(page);
    await page.goto("/id");
    await expect(banner(page)).toBeVisible();
    // It does not take the focus.
    await expect(page.locator("body")).toBeFocused();
    await page.waitForLoadState("networkidle");
    await toAbout(page);
    await expect(banner(page)).toBeVisible();
    expect(requests).toEqual([]);
    expect(await layer(page)).toEqual([]);
  });

  test("declining is remembered, and nothing goes to Google", async ({ page }) => {
    const requests = await google(page);
    await page.goto("/id");
    await decline(page).click();
    await expect(banner(page)).toHaveCount(0);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await toAbout(page);
    await expect(banner(page)).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("allowing loads the tag once, without ad features", async ({ page }) => {
    const requests = await google(page);
    await page.goto("/id");
    await allow(page).click();
    await expect(banner(page)).toHaveCount(0);
    await expect
      .poll(() => requests)
      .toEqual([`https://www.googletagmanager.com/gtag/js?id=${id}`]);
    expect(await layer(page)).toContainEqual([
      "config",
      id,
      { allow_google_signals: false, allow_ad_personalization_signals: false },
    ]);
    await toAbout(page);
    // Page changes are left to Enhanced Measurement, so nothing is counted twice.
    expect(await events(page)).toEqual([]);
    expect(requests).toHaveLength(1);
    await page.reload();
    await expect.poll(() => requests.length).toBe(2);
    await expect(banner(page)).toHaveCount(0);
  });

  test("withdrawing removes the cookies and stops the requests", async ({ page }) => {
    const requests = await google(page);
    await page.goto("/id");
    await allow(page).click();
    await expect.poll(async () => (await cookies(page)).length).toBe(2);

    await settings(page).click();
    await expect(banner(page)).toBeFocused();
    const reloaded = page.waitForEvent("load");
    await decline(page).click();
    await reloaded;
    await page.waitForLoadState("networkidle");
    await toAbout(page);
    await expect(banner(page)).toHaveCount(0);
    expect(await cookies(page)).toEqual([]);
    expect(requests).toHaveLength(1);
  });

  test("withdrawing keeps a half-filled form, and the tag goes on the next page", async ({
    page,
  }) => {
    const requests = await google(page);
    await page.goto("/id/contact");
    await allow(page).click();
    await expect.poll(() => requests.length).toBe(1);
    const message = page.locator("main [name=message]");
    await message.fill("Kami perlu sistem perawatan mesin.");
    await settings(page).click();
    await decline(page).click();
    await expect(banner(page)).toHaveCount(0);
    expect(await page.evaluate((name) => window[`ga-disable-${name}`], id!)).toBe(true);
    expect(await cookies(page)).toEqual([]);
    // A reload would have started by now.
    await page.waitForTimeout(500);
    await expect(message).toHaveValue("Kami perlu sistem perawatan mesin.");

    const reloaded = page.waitForEvent("load");
    await toAbout(page);
    await reloaded;
    expect(await layer(page)).toEqual([]);
    expect(requests).toHaveLength(1);
  });

  test("a withdrawal in another tab removes the tag from this one", async ({ page, context }) => {
    await google(page);
    await page.goto("/id");
    await allow(page).click();
    const other = await context.newPage();
    await other.goto("/id");
    await settings(other).click();
    const reloaded = page.waitForEvent("load");
    await decline(other).click();
    await reloaded;
    await expect(settings(page)).toBeVisible();
    expect(await layer(page)).toEqual([]);
  });

  test("WhatsApp clicks are counted only with consent", async ({ page, context }) => {
    await google(page);
    await context.route("https://wa.me/**", (route) => route.fulfill({ contentType: "text/html" }));
    await page.goto("/id/contact");
    const link = page.getByRole("contentinfo").getByRole("link", { name: /WhatsApp/ });
    // The link has no target, so keep the page here.
    await link.evaluate((a) => a.setAttribute("target", "_blank"));
    await decline(page).click();
    await link.click();
    expect(await layer(page)).toEqual([]);

    await settings(page).click();
    await allow(page).click();
    await link.click();
    expect(await events(page)).toEqual([["event", "whatsapp_click"]]);
  });

  for (const [endpoint, path, submit, event] of [
    ["leads", "/id/contact", "Kirim Kebutuhan Proyek", "generate_lead"],
    ["waitlist", "/id/ecosystem", "Gabung Waitlist", "join_waitlist"],
  ] as const) {
    test(`a sent ${endpoint} form is counted, without what was typed`, async ({ page }) => {
      await google(page);
      await page.route("https://challenges.cloudflare.com/**", (route) =>
        route.fulfill({
          contentType: "text/javascript",
          body: `window.turnstile = { render: (_, o) => (setTimeout(o.callback, 50, "token"), "w"),
            reset() {}, remove() {}, getResponse: () => "token" };
            window[new URL(document.currentScript.src).searchParams.get("onload")]();`,
        }),
      );
      await page.route(`**/api/${endpoint}`, (route) =>
        route.fulfill({ status: 201, json: { data: { id: "lead-1" } } }),
      );
      await page.goto(path);
      await allow(page).click();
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
      await page.getByRole("button", { name: submit }).click();
      await expect.poll(() => events(page)).toEqual([["event", event]]);
      expect(JSON.stringify(await layer(page))).not.toMatch(/budi|perawatan|token/i);
    });
  }

  test("works where storage is blocked", async ({ page }) => {
    const requests = await google(page);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("blocked", "SecurityError");
        },
      }),
    );
    await page.goto("/id");
    await decline(page).click();
    await expect(banner(page)).toHaveCount(0);
    await toAbout(page);
    await expect(banner(page)).toHaveCount(0);
    expect(requests).toEqual([]);

    await settings(page).click();
    await allow(page).click();
    await expect.poll(() => requests.length).toBe(1);
    expect(errors.filter((text) => text.includes("blocked"))).toEqual([]);
  });

  test("works with the keyboard, and returns the focus", async ({ page }) => {
    await google(page);
    await page.goto("/id");
    await allow(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();

    await settings(page).press("Enter");
    await expect(banner(page)).toBeFocused();
    await allow(page).press("Enter");
    await expect(banner(page)).toHaveCount(0);
    await expect(settings(page)).toBeFocused();
  });

  for (const [width, height, text] of [
    [390, 700, "100%"],
    // 1280x1024 at 400% zoom, the reference size of WCAG 1.4.10.
    [320, 256, "100%"],
    [320, 568, "200%"],
  ] as const)
    test(`never covers what has the keyboard focus, ${width}x${height} at ${text}`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === "webkit", "Safari skips links by default");
      await page.setViewportSize({ width, height });
      await page.goto("/id/contact");
      await page.addStyleTag({ content: `html { font-size: ${text} }` });
      await expect(banner(page)).toBeAttached();
      const position = () => banner(page).evaluate((element) => getComputedStyle(element).position);
      await expect.poll(position).toBe(height === 700 ? "sticky" : "static");
      for (let step = 0; step < 60; step++) {
        await page.keyboard.press("Tab");
        const hidden = await page.evaluate(() => {
          const element = document.activeElement!;
          const region = document.querySelector("section[aria-label='Persetujuan analitik']")!;
          if (region.contains(element) || element === document.body) return null;
          const { bottom, height } = element.getBoundingClientRect();
          const { top } = region.getBoundingClientRect();
          // Something taller than the room above the banner (and below the header) cannot fit.
          return height <= top - 64 && bottom > top + 1 ? element.outerHTML.slice(0, 200) : null;
        });
        expect(hidden).toBeNull();
      }
    });

  test("takes a click while the page changes", async ({ page }) => {
    await google(page);
    await page.goto("/id");
    test.skip(!(await page.evaluate(() => "startViewTransition" in document)), "no transitions");
    await page.addStyleTag({
      content:
        "::view-transition-old(*), ::view-transition-new(*) { animation-duration: 3s !important }",
    });
    await page.evaluate(() => {
      const native = document.startViewTransition.bind(document);
      document.startViewTransition = (options) => {
        const transition = native(options);
        void transition.ready.then(() => document.body.setAttribute("data-moving", ""));
        void transition.finished.then(() => document.body.removeAttribute("data-moving"));
        return transition;
      };
    });
    const box = (await decline(page).boundingBox())!;
    await page.getByRole("contentinfo").getByRole("link", { name: "Tentang" }).click();
    await page.waitForSelector("body[data-moving]");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    expect(await page.evaluate(() => localStorage.getItem("analytics-consent"))).toBe("denied");
    await expect(page.locator("body[data-moving]")).toHaveCount(1);
  });

  for (const colorScheme of ["light", "dark"] as const) {
    for (const locale of ["id", "en"]) {
      test(`the banner passes axe in ${colorScheme}, ${locale}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.goto(`/${locale}`);
        await expect(allow(page).or(button(page, "Allow analytics"))).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id }) => id)).toEqual([]);
      });
    }
  }

  for (const locale of ["id", "en"]) {
    test(`no sideways scroll at 320px, and two equal buttons, ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(`/${locale}`);
      const region = page.locator("body > section[aria-label]");
      await expect(region).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      const [first, second] = await region
        .getByRole("button")
        .evaluateAll((all) => all.map((b) => [b.clientWidth, b.clientHeight, b.className]));
      expect(first).toEqual(second);
    });
  }
});
