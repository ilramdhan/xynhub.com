import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SLUGS = ["startup-infrastructure-strategy", "laravel-vs-golang", "cost-of-bad-it-vendors"];
const locales = ["id", "en"];
const paths = (locale: string) => [
  `/${locale}/insights`,
  ...SLUGS.map((slug) => `/${locale}/insights/${slug}`),
  `/${locale}/faq`,
  `/${locale}/legal/privacy`,
  `/${locale}/legal/terms`,
];

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => {}));
};

/** The distance from the bottom of the header to the top of the element. */
const belowHeader = (page: Page, selector: string) =>
  page.evaluate(
    (s) =>
      document.querySelector(s)!.getBoundingClientRect().top -
      document.querySelector("header")!.getBoundingClientRect().bottom,
    selector,
  );

test("from the index to an article and along its contents", async ({ page }) => {
  await page.goto("/id/insights");
  await page
    .getByRole("main")
    .getByRole("link", { name: /^Baca artikel/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/id\/insights\/[a-z-]+$/);
  const contents = page.getByRole("navigation", { name: "Daftar isi" });
  const ids = await page.locator("main h2[id]").evaluateAll((all) => all.map((h) => `#${h.id}`));
  expect(ids.length).toBeGreaterThan(0);
  expect(
    await contents.getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href"))),
  ).toEqual(ids);
  await contents.getByRole("link").nth(1).click();
  await expect.poll(() => belowHeader(page, ids[1]!)).toBeLessThan(24);
  expect(await belowHeader(page, ids[1]!)).toBeGreaterThanOrEqual(0);
});

test("a FAQ link opens its question below the header", async ({ page }) => {
  await page.goto("/id/faq#project-cost");
  const question = page.locator("#project-cost");
  await expect(question).toHaveAttribute("open", "");
  await expect.poll(() => belowHeader(page, "#project-cost")).toBeLessThan(8);
  expect(await belowHeader(page, "#project-cost")).toBeGreaterThanOrEqual(-1);

  // The hash also changes on the same page.
  await page.evaluate(() => (location.hash = "warranty"));
  await expect(page.locator("#warranty")).toHaveAttribute("open", "");

  await question.getByRole("link", { name: /^Tautan ke pertanyaan:/ }).click();
  await expect(page).toHaveURL(/#project-cost$/);
  await expect.poll(() => belowHeader(page, "#project-cost")).toBeLessThan(8);

  const ids = await page.locator("[id]").evaluateAll((all) => all.map((item) => item.id));
  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  await expect(page.locator("main details")).toHaveCount(30);
});

test("unknown slugs and documents answer 404", async ({ page }) => {
  for (const path of ["/id/insights/nope", "/en/insights/Bad_Slug", "/id/legal/cookies"]) {
    expect((await page.goto(path))!.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("a wide table and long code do not widen a 390px page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "/id/dev/ui");
  for (const name of ["Tabel", "Kode"]) {
    const box = page.getByRole("group", { name });
    expect(await box.evaluate((e) => e.scrollWidth > e.clientWidth), name).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("wide tables scroll inside their own box", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "/id/legal/privacy");
  const box = page.getByRole("group", { name: "Tabel" });
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await box.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await box.focus();
  await expect(box).toBeFocused();
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const locale of locales) {
    test(`reading pages pass axe in ${colorScheme}, ${locale}`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const path of paths(locale)) {
        await open(page, path);
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
        await page
          .locator("main details")
          .evaluateAll((all) => all.forEach((item) => item.setAttribute("open", "")));
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)]),
          path,
        ).toEqual([]);
      }
    });
  }
}

for (const width of [320, 390, 768, 1024, 1440]) {
  for (const locale of locales) {
    test(`reading pages fit ${width}px in ${locale}`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths(locale)) {
        await open(page, path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);

        // Links inside running text are exempt from the target size.
        const small = await page
          .locator("main :is(a, button, summary):visible:not(p a, li > a.underline, td a)")
          .evaluateAll((all) =>
            all
              .filter((item) => item.getBoundingClientRect().height < 44)
              .map((i) => i.textContent),
          );
        expect(small, path).toEqual([]);

        // A word that spans two lines has more than one line top.
        const broken = await page.locator("main :is(h1, h2, h3)").evaluateAll((headings) =>
          headings.flatMap((heading) => {
            const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
            const words: string[] = [];
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              for (const { 0: word, index } of node.textContent!.matchAll(/[^\s/-]+/g)) {
                const range = document.createRange();
                range.setStart(node, index);
                range.setEnd(node, index + word.length);
                if (new Set([...range.getClientRects()].map(({ top }) => top)).size > 1)
                  words.push(word);
              }
            }
            return words;
          }),
        );
        expect(broken, path).toEqual([]);
      }
    });
  }
}

test("reading pages fit a phone with 200% text", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of locales.flatMap(paths)) {
    await open(page, path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
});

test("reading pages are complete without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/id/faq#project-cost");
  const question = page.locator("#project-cost");
  // Some browsers open the target on their own.
  if ((await question.getAttribute("open")) === null) await question.locator("summary").click();
  await expect(question.locator("> p")).toBeVisible();

  await page.goto("/id/legal/privacy");
  await expect(page.getByRole("table")).toBeVisible();
  await page.goto("/id/insights/laravel-vs-golang");
  await expect(page.getByRole("navigation", { name: "Daftar isi" })).toBeVisible();
  await context.close();
});

test("every page has its own metadata, legal documents stay unindexed", async ({
  page,
  baseURL,
}) => {
  const path = async (selector: string) =>
    new URL((await page.locator(selector).getAttribute("href"))!, baseURL).pathname;
  const titles = new Set<string>();
  for (const locale of locales) {
    for (const current of paths(locale)) {
      await page.goto(current);
      const rest = current.slice(3);
      expect(await path("link[rel=canonical]")).toBe(current);
      expect(await path("link[hreflang=id]")).toBe(`/id${rest}`);
      expect(await path("link[hreflang=en]")).toBe(`/en${rest}`);
      expect(await path("link[hreflang=x-default]")).toBe(rest);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S/);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /\S/);
      await expect(page).toHaveTitle(/ \| XYN$/);
      if (rest.startsWith("/legal")) {
        // Exact: "noindex, nofollow" is the default of every page outside production.
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
      }
      titles.add(await page.title());
    }
  }
  // "Insights" and both legal titles differ per language, "FAQ" does not have to.
  expect(titles.size).toBeGreaterThanOrEqual(paths("id").length * 2 - 2);
});
