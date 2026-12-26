import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const locales = ["id", "en"];
const paths = (locale: string) => [`/${locale}/about`, `/${locale}/ecosystem`];
const all = locales.flatMap(paths);

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => {}));
};

// Without JavaScript, so nothing depends on it.
test("every product is marked with its status", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const locale of locales) {
    const products = JSON.parse(
      readFileSync(`src/server/mock/fixtures/products.${locale}.json`, "utf8"),
    ) as { name: string; status: "active" | "planned" | "future" }[];
    const { status, unavailable } = JSON.parse(
      readFileSync(`messages/${locale}.json`, "utf8"),
    ).ecosystem;

    await page.goto(`/${locale}/ecosystem`);
    for (const product of products) {
      const heading = page.getByRole("heading", {
        level: 3,
        name: `${product.name} ${status[product.status]}`,
        exact: true,
      });
      await expect(heading).toBeVisible();
      const section = page.locator("main section").filter({ has: heading });
      await expect(section.locator("h2")).toHaveText(status[product.status]);
      if (product.status !== "active") {
        await expect(section.getByText(unavailable[product.status])).toBeVisible();
      }
    }
    await expect(page.locator("main h3")).toHaveCount(products.length);
    // Without JavaScript the form cannot send, so the address is offered instead.
    await expect(page.locator('#waitlist a[href="mailto:info@xynhub.com"]')).toHaveCount(1);
    await expect(page.locator("#waitlist form button[type=submit]")).toBeDisabled();
  }
  await context.close();
});

test("the name diagram has a text equivalent", async ({ page }) => {
  await page.goto("/id/about");
  await expect(page.getByRole("img", { name: /bisnis, teknologi, dan manusia/ })).toBeVisible();
  await page.getByText("Lihat diagram sebagai teks").press("Enter");
  await expect(page.locator("main details li")).toHaveText(["Bisnis", "Teknologi", "Manusia"]);
  await page.getByRole("main").getByRole("link", { name: "Lihat Portofolio" }).click();
  await expect(page).toHaveURL(/\/id\/work$/);
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const locale of locales) {
    test(`about and ecosystem pass axe in ${colorScheme}, ${locale}`, async ({ page }) => {
      test.slow();
      // axe also looks into frames, and Cloudflare's widget is not ours to check.
      await page.route("https://challenges.cloudflare.com/**", (route) => route.abort());
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const path of paths(locale)) {
        await open(page, path);
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
        await page
          .locator("main details")
          .evaluateAll((items) => items.forEach((item) => item.setAttribute("open", "")));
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
  test(`about and ecosystem fit ${width}px`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 900 });
    for (const path of all) {
      await open(page, path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);
      const small = await page
        // Links inside a label are not targets of their own.
        .locator("main :is(a:not(label a), button, summary):visible")
        .evaluateAll((items) =>
          items
            .filter((item) => {
              // The checkbox grows its 24px box with a pseudo-element.
              const grown = -2 * (parseFloat(getComputedStyle(item, "::after").top) || 0);
              return item.getBoundingClientRect().height + grown < 44;
            })
            .map((item) => item.textContent),
        );
      expect(small, path).toEqual([]);
    }
  });
}

test("about and ecosystem fit a phone with 200% text", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of all) {
    await open(page, path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
    // A long word can leave its paragraph and still fit on the page.
    const wide = await page
      .locator("main p")
      .evaluateAll((items) =>
        items.filter((p) => p.scrollWidth > p.clientWidth).map((p) => p.textContent),
      );
    expect(wide, path).toEqual([]);
  }
});

test("about and ecosystem are static, with their own metadata", async ({ page, baseURL }) => {
  const { routes } = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8"));
  expect(Object.keys(routes)).toEqual(expect.arrayContaining(all));

  const path = async (selector: string) =>
    new URL((await page.locator(selector).getAttribute("href"))!, baseURL).pathname;
  const titles = new Set<string>();
  for (const current of all) {
    await page.goto(current);
    const rest = current.slice(3);
    expect(await path("link[rel=canonical]")).toBe(current);
    expect(await path("link[hreflang=id]")).toBe(`/id${rest}`);
    expect(await path("link[hreflang=en]")).toBe(`/en${rest}`);
    expect(await path("link[hreflang=x-default]")).toBe(rest);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /\S/);
    await expect(page).toHaveTitle(/ \| XYN$/);
    await expect(page.locator("h1")).toHaveCount(1);
    titles.add(await page.title());
  }
  expect(titles.size).toBe(4);
});
