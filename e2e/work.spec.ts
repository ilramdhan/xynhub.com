import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SLUGS = [
  "semi-erp-manufacturing",
  "retail-pos",
  "industrial-cmms",
  "personal-finance-app",
  "golang-grpc-platform",
  "kubernetes-monitoring",
];

const projects = (page: Page) => page.locator("main li > article");
const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });

test("the filter works with the mouse and keeps other query parts", async ({ page }) => {
  await page.goto("/id/work?utm_source=x#main");
  await expect(projects(page)).toHaveCount(6);
  await expect(page.getByRole("status")).toHaveText("6 proyek");
  await expect(radio(page, "Semua industri")).toBeChecked();

  await page.getByText("Manufaktur", { exact: true }).first().click();
  await expect(page).toHaveURL(/\/id\/work\?utm_source=x&industry=manufacturing#main$/);
  await expect(projects(page)).toHaveCount(3);
  await expect(page.getByRole("status")).toHaveText("3 proyek di industri Manufaktur");

  await page.getByRole("group").getByText("Semua industri").click();
  await expect(page).toHaveURL(/\/id\/work\?utm_source=x#main$/);
  await expect(projects(page)).toHaveCount(6);
});

test("the filter works with the keyboard", async ({ page }) => {
  await page.goto("/en/work");
  await expect(projects(page)).toHaveCount(6);
  await radio(page, "All industries").focus();
  await page.keyboard.press("ArrowRight");
  await expect(radio(page, "Manufacturing")).toBeChecked();
  await expect(radio(page, "Manufacturing")).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("3 projects in Manufacturing");
  await page.keyboard.press("ArrowRight");
  await expect(radio(page, "Retail")).toBeChecked();
  await expect(page).toHaveURL(/industry=retail$/);
  await expect(page.getByRole("status")).toHaveText("1 project in Retail");
  // The same number again has to change the text, or nothing is announced.
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("status")).toHaveText("1 project in Finance");
});

test("a choice made before the scripts ran is kept, with its focus", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/id/work", { waitUntil: "commit" });
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await radio(page, "Ritel").check();
  await radio(page, "Ritel").focus();
  release();
  await expect(page).toHaveURL(/industry=retail$/);
  await expect(projects(page)).toHaveCount(1);
  await expect(radio(page, "Ritel")).toBeChecked();
  await expect(radio(page, "Ritel")).toBeFocused();
  await radio(page, "Semua industri").check();
  await expect(projects(page)).toHaveCount(6);
});

test("the filter follows a link to the page without it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/id/work?industry=retail");
  await expect(projects(page)).toHaveCount(1);
  await page.getByRole("banner").getByRole("link", { name: "Portofolio" }).click();
  await expect(page).toHaveURL(/\/id\/work$/);
  await expect(projects(page)).toHaveCount(6);
  await expect(radio(page, "Semua industri")).toBeChecked();
});

test("the filter survives a reload and a language change", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/id/work?industry=finance");
  await expect(projects(page)).toHaveCount(1);
  await page.reload();
  await expect(radio(page, "Keuangan")).toBeChecked();
  await expect(projects(page)).toHaveCount(1);

  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/work\?industry=finance$/);
  await expect(radio(page, "Finance")).toBeChecked();
  await expect(projects(page)).toHaveCount(1);
});

test("an unknown industry shows everything", async ({ page }) => {
  await page.goto("/id/work?industry=nope");
  await expect(radio(page, "Semua industri")).toBeChecked();
  await expect(projects(page)).toHaveCount(6);
});

test("everything is there without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/id/work?industry=retail");
  await expect(projects(page)).toHaveCount(6);
  for (const project of await projects(page).all()) await expect(project).toBeVisible();
  await expect(page.locator("main fieldset")).toBeHidden();

  await page.goto("/id/work/retail-pos");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main h2")).toHaveCount(7);
  await context.close();
});

test("a detail page leads to the next one and wraps around", async ({ page }) => {
  await page.goto("/id/work");
  await page.getByRole("link", { name: "Baca studi kasus Semi-ERP" }).click();
  await expect(page).toHaveURL(/\/id\/work\/semi-erp-manufacturing$/);
  for (const slug of [...SLUGS.slice(1), SLUGS[0]!]) {
    await page
      .locator("main section")
      .filter({ has: page.getByRole("heading", { name: "Proyek berikutnya" }) })
      .getByRole("link")
      .click();
    await expect(page).toHaveURL(new RegExp(`/id/work/${slug}$`));
  }
});

test("unknown slugs are a real 404", async ({ page }) => {
  for (const path of ["/id/work/nope", "/en/work/Not_A_Slug"]) {
    const response = await page.goto(path);
    expect(response!.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const locale of ["id", "en"]) {
    test(`work pages pass axe in ${colorScheme}, ${locale}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const path of ["work", "work?industry=retail", "work/kubernetes-monitoring"]) {
        await page.goto(`/${locale}/${path}`);
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page
          .locator("main details")
          .evaluateAll((all) => all.forEach((item) => item.setAttribute("open", "")));
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual(
          [],
        );
      }
    });
  }
}

for (const width of [320, 390, 768, 1024, 1440]) {
  for (const locale of ["id", "en"]) {
    test(`work pages fit ${width}px in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["work", ...SLUGS.map((slug) => `work/${slug}`)]) {
        await page.goto(`/${locale}/${path}`);
        await page.evaluate(() => document.fonts.ready.then(() => {}));
        const problems = await page.evaluate(() => {
          const found: string[] = [];
          const scroll = document.documentElement.scrollWidth;
          if (scroll !== window.innerWidth) found.push(`sideways scroll ${scroll}`);

          // A radio counts with its label.
          for (const item of document.querySelectorAll("main :is(a, button, summary, label)")) {
            const { height } = item.getBoundingClientRect();
            if (height > 0 && height < 43.5) found.push(`small: ${item.textContent}`);
          }
          // Each label is drawn right after its box.
          for (const text of document.querySelectorAll("main svg rect + text")) {
            const inner = text.getBoundingClientRect();
            if (inner.width === 0) continue;
            const box = text.previousElementSibling!.getBoundingClientRect();
            if (
              inner.left < box.left + 4 ||
              inner.right > box.right - 4 ||
              inner.top < box.top ||
              inner.bottom > box.bottom
            )
              found.push(`outside box: ${text.textContent}`);
          }
          // A word that spans two lines has more than one client rect.
          for (const heading of document.querySelectorAll("main :is(h1, h2)")) {
            const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              for (const { 0: word, index } of node.textContent!.matchAll(/[^\s-]+/g)) {
                const range = document.createRange();
                range.setStart(node, index);
                range.setEnd(node, index + word.length);
                if (new Set([...range.getClientRects()].map(({ top }) => top)).size > 1)
                  found.push(`broken word: ${word}`);
              }
            }
          }
          return found;
        });
        expect(problems, `${locale}/${path}`).toEqual([]);
      }
    });
  }
}
