import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SLUGS = [
  "custom-software",
  "it-consulting",
  "developer-talent",
  "cloud-infrastructure",
  "product-design",
  "maintenance-support",
];
const locales = ["id", "en"];
const paths = (locale: string) => [
  `/${locale}/services`,
  ...SLUGS.map((slug) => `/${locale}/services/${slug}`),
];

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => {}));
};

test("from the index to a service to the contact page", async ({ page }) => {
  await page.goto("/id/services");
  await page.getByRole("link", { name: "Lihat layanan Desain UI/UX & Produk" }).click();
  await expect(page).toHaveURL(/\/id\/services\/product-design$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Desain UI/UX & Produk");
  const contact = /\/id\/contact\?service=product-design$/;
  await expect(
    page.getByRole("main").getByRole("link", { name: "Mulai Proyek Anda" }),
  ).toHaveAttribute("href", contact);
  await page.getByRole("link", { name: "Bahas layanan ini" }).click();
  await expect(page).toHaveURL(contact);
  await expect(page.getByRole("combobox", { name: "Layanan yang dibutuhkan" })).toHaveText(
    "Desain UI/UX dan produk",
  );
});

test("unknown slugs answer 404", async ({ page }) => {
  for (const path of ["/id/services/nope", "/en/services/Bad_Slug", "/id/services/nope"]) {
    expect((await page.goto(path))!.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("a service shows only the sections it has, in alternating tones", async ({ page }) => {
  for (const [slug, tones, headings] of [
    [
      "custom-software",
      ["surface", "default", "surface"],
      ["Yang kami kerjakan", "Teknologi", "Studi kasus terkait", "Pertanyaan tentang layanan ini"],
    ],
    [
      "it-consulting",
      ["surface", "default"],
      ["Yang kami kerjakan", "Pertanyaan tentang layanan ini"],
    ],
    [
      "product-design",
      ["surface", "default"],
      ["Yang kami kerjakan", "Teknologi", "Pertanyaan tentang layanan ini"],
    ],
  ] as const) {
    await page.goto(`/id/services/${slug}`);
    const sections = page.locator("main section[data-tone]");
    expect(
      await sections.evaluateAll((all) => all.map((s) => s.getAttribute("data-tone"))),
    ).toEqual(tones);
    // The last heading belongs to the CTA band.
    await expect(page.locator("main h2")).toHaveText([...headings, /./]);
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const locale of locales) {
    test(`services pass axe in ${colorScheme}, ${locale}`, async ({ page }) => {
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
    test(`services fit ${width}px in ${locale}`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths(locale)) {
        await open(page, path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);

        const small = await page
          .locator("main :is(a, button, summary):visible")
          .evaluateAll((all) =>
            all
              .filter((item) => item.getBoundingClientRect().height < 44)
              .map((i) => i.textContent),
          );
        expect(small, path).toEqual([]);

        // A word that spans two lines has more than one line top.
        const broken = await page.locator("main :is(h1, h2, h3, dt)").evaluateAll((headings) =>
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

test("services fit a phone with 200% text", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of locales.flatMap(paths)) {
    await open(page, path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
});

// They would also render on demand, so only the build output tells.
test("every service is generated at build time", () => {
  const { routes } = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8"));
  expect(Object.keys(routes)).toEqual(expect.arrayContaining(locales.flatMap(paths)));
});

test("services are complete without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/id/services");
  await expect(page.locator("main h2 a")).toHaveCount(6);
  await expect(page.locator("main dt")).toHaveCount(4);
  await expect(page.getByText("Studi kelayakan", { exact: true })).toBeVisible();

  await page.goto("/id/services/custom-software");
  for (const heading of await page.locator("main :is(h1, h2, h3)").all()) {
    await expect(heading).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Bahas layanan ini" })).toBeVisible();
  const faq = page.locator("main details").last();
  await faq.locator("summary").click();
  await expect(faq.locator("> p")).toBeVisible();
  await context.close();
});

test("every service has its own metadata in both languages", async ({ page, baseURL }) => {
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
      titles.add(await page.title());
    }
  }
  expect(titles.size).toBe(14);
});
