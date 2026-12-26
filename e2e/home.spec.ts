import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const slides = (page: Page) => page.locator("#work-track > article");
const slideLeft = async (page: Page, index: number) => {
  const track = (await page.locator("#work-track").boundingBox())!;
  return Math.round((await slides(page).nth(index).boundingBox())!.x - track.x);
};

for (const colorScheme of ["light", "dark"] as const) {
  for (const locale of ["id", "en"]) {
    test(`home passes axe with everything open in ${colorScheme}, ${locale}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
      for (const open of [false, true]) {
        await page
          .locator("main details")
          .evaluateAll(
            (all, value) => all.forEach((item) => item.toggleAttribute("open", value)),
            open,
          );
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual(
          [],
        );
      }
    });
  }
}

for (const [width, height] of [
  [1440, 900],
  [390, 844],
] as const) {
  test(`title and both actions are above the fold at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const [locale, start, work] of [
      ["id", "Mulai Proyek Anda", "Lihat Portofolio"],
      ["en", "Start Your Project", "View Our Work"],
    ] as const) {
      await page.goto(`/${locale}`);
      const hero = page.locator("main > section").first();
      await expect(hero.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
      await expect(hero.getByRole("link", { name: start })).toBeInViewport({ ratio: 1 });
      await expect(hero.getByRole("link", { name: work })).toBeInViewport({ ratio: 1 });
    }
  });
}

test("the buttons move one project at a time and stop at the ends", async ({ page }) => {
  await page.goto("/id");
  const previous = page.getByRole("button", { name: "Lihat proyek sebelumnya" });
  const next = page.getByRole("button", { name: "Lihat proyek berikutnya" });
  await expect(slides(page)).toHaveCount(3);
  await expect(previous).toHaveAttribute("aria-disabled", "true");

  await next.press("Enter");
  await expect.poll(() => slideLeft(page, 1)).toBeLessThanOrEqual(5);
  await expect(previous).toHaveAttribute("aria-disabled", "false");
  await next.press("Enter");
  await expect.poll(() => slideLeft(page, 2)).toBeLessThanOrEqual(5);
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await expect(next).toBeFocused();

  await next.press("Enter");
  await previous.press("Enter");
  await expect.poll(() => slideLeft(page, 1)).toBeGreaterThanOrEqual(0);
});

test("the buttons know about scrolling that happened before the scripts ran", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/id", { waitUntil: "commit" });
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await page
    .locator("#work-track")
    .evaluate((track) => track.scrollTo({ left: track.scrollWidth, behavior: "instant" }));
  await expect.poll(() => slideLeft(page, 2)).toBeLessThanOrEqual(5);
  release();
  const previous = page.getByRole("button", { name: "Lihat proyek sebelumnya" });
  await expect(previous).toHaveAttribute("aria-disabled", "false");
  await previous.press("Enter");
  await expect.poll(() => slideLeft(page, 1)).toBeLessThanOrEqual(5);
});

test("keyboard focus brings its project into view", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari skips links by default");
  await page.goto("/id");
  await slides(page).nth(0).locator("summary").focus();
  await page.keyboard.press("Tab");
  await expect(slides(page).nth(1).getByRole("link")).toBeFocused();
  await expect.poll(() => slideLeft(page, 1)).toBeLessThanOrEqual(5);
  await expect.poll(() => slideLeft(page, 1)).toBeGreaterThanOrEqual(0);
});

test("everything is there without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/id");
  await expect(page.locator("main h2")).toHaveCount(7);
  for (const heading of await page.locator("main :is(h1, h2, h3)").all()) {
    await expect(heading).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "Lihat proyek berikutnya" })).toBeHidden();
  await slides(page).nth(2).getByRole("link").scrollIntoViewIfNeeded();
  await expect(slides(page).nth(2).getByRole("link")).toBeInViewport();

  const answer = page.getByText("Aplikasi web sederhana mulai dari Rp 15.000.000");
  await expect(answer).toBeHidden();
  await page.getByText("Berapa biaya sebuah proyek?").click();
  await expect(answer).toBeVisible();
  await expect(page.locator("main > section").nth(6).locator("details")).toHaveCount(5);
  await context.close();
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`fits ${width}px: no sideways scroll, small targets or overflowing diagram text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of ["id", "en"]) {
      await page.goto(`/${locale}`);
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

      const small = await page
        .locator("main :is(a, button, summary):visible")
        .evaluateAll((all) =>
          all.filter((item) => item.getBoundingClientRect().height < 44).map((i) => i.textContent),
        );
      expect(small).toEqual([]);

      // Each label is drawn right after its box.
      const labels = page.locator("#work-track svg:visible rect + text");
      // 5 + 6 + 8 modules and three systems.
      await expect(labels).toHaveCount(22);
      const outside = await labels.evaluateAll((all) =>
        all.flatMap((text) => {
          const inner = text.getBoundingClientRect();
          const box = text.previousElementSibling!.getBoundingClientRect();
          const fits =
            inner.left >= box.left + 4 &&
            inner.right <= box.right - 4 &&
            inner.top >= box.top &&
            inner.bottom <= box.bottom;
          return fits ? [] : [text.textContent];
        }),
      );
      expect(outside).toEqual([]);
    }
  });
}

test("metadata names the page, its canonical URL and both languages", async ({ page, baseURL }) => {
  await page.goto("/en");
  await expect(page).toHaveTitle("XYN, software house and IT consultancy in Surakarta");
  const href = (selector: string) => page.locator(selector).getAttribute("href");
  // SITE_URL is fixed at build time, so only the path is compared.
  const path = async (selector: string) => new URL((await href(selector))!, baseURL).pathname;
  expect(await path("link[rel=canonical]")).toBe("/en");
  expect(await path("link[hreflang=id]")).toBe("/id");
  expect(await path("link[hreflang=en]")).toBe("/en");
  expect(await path("link[hreflang=x-default]")).toBe("/");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "en_US");
});
