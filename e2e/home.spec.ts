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

const processSection = (page: Page) => page.locator("main > section").nth(3);
const names = (page: Page) => processSection(page).locator("ul > li");
const activeName = (page: Page) => processSection(page).locator("ul > li[data-active]");
const readStep = (page: Page, index: number) =>
  processSection(page)
    .locator("ol > li")
    .nth(index)
    .evaluate((step) => step.scrollIntoView({ block: "center", behavior: "instant" }));

const steps = {
  id: ["Discovery", "Proposal", "Kickoff", "Pengembangan", "Serah terima", "Dukungan"],
  en: ["Discovery", "Proposal", "Kickoff", "Development", "Handover", "Support"],
};
const desktop = { width: 1440, height: 900 };

test.describe("the steps of how we work", () => {
  test.use({ viewport: desktop });

  test("the list follows reading down and up, without a gap", async ({ page }) => {
    await page.goto("/id");
    // Before the section the first step counts, after it the last one.
    await expect(activeName(page)).toHaveText("Discovery");
    for (const index of [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0]) {
      await readStep(page, index);
      await expect(activeName(page)).toHaveText(steps.id[index]!);
      await expect(activeName(page).locator("span")).toHaveCSS("opacity", "1");
      await expect(names(page).first()).toBeInViewport({ ratio: 1 });
      await expect(names(page).last()).toBeInViewport({ ratio: 1 });
    }

    // Between two steps, small distances at a time.
    const top = await page.evaluate(() => scrollY);
    for (let offset = 0; offset < 900; offset += 60) {
      await page.evaluate((y) => scrollTo(0, y), top + offset);
      await expect(activeName(page)).toHaveCount(1);
    }
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(activeName(page)).toHaveText("Dukungan");
    await page.evaluate(() => scrollTo(0, 0));
    await expect(activeName(page)).toHaveText("Discovery");
  });

  test("the list is still right after an answer above or below has opened", async ({ page }) => {
    await page.goto("/id");
    await readStep(page, 3);
    await expect(activeName(page)).toHaveText("Pengembangan");
    await page
      .locator("main details")
      .evaluateAll((all) => all.forEach((item) => item.toggleAttribute("open", true)));
    // Far enough to leave the old range, or the marker would be right without a refresh.
    await page
      .locator("main > section")
      .first()
      .evaluate((section) => (section.style.paddingBottom = "3000px"));
    await page.waitForTimeout(500);
    for (const index of [5, 2, 0]) {
      await readStep(page, index);
      await expect(activeName(page)).toHaveText(steps.id[index]!);
    }
  });

  test("resizing to a phone and back keeps the positions", async ({ page }) => {
    await page.goto("/id");
    await readStep(page, 3);
    await expect(activeName(page)).toHaveText("Pengembangan");

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(names(page).first()).toBeHidden();
    await expect(activeName(page)).toHaveCount(0);
    await readStep(page, 1);
    await expect(processSection(page).locator("ol > li").nth(1)).toBeInViewport({ ratio: 1 });

    await page.setViewportSize(desktop);
    for (const index of [4, 1]) {
      await readStep(page, index);
      await expect(activeName(page)).toHaveText(steps.id[index]!);
      const { y } = (await processSection(page).getByRole("heading", { level: 2 }).boundingBox())!;
      expect(y).toBeGreaterThanOrEqual(64);
    }
  });

  test("the column is sticky only where it fits", async ({ page }) => {
    await page.goto("/id");
    const column = processSection(page).locator("div:has(> h2)");
    await page.setViewportSize({ width: 1024, height: 600 });
    await expect(column).toHaveCSS("position", "sticky");
    await readStep(page, 3);
    await expect(names(page).last()).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 1024, height: 400 });
    await expect(column).toHaveCSS("position", "static");
  });

  test("changing the language halfway starts the new list correctly", async ({ page }) => {
    await page.goto("/id");
    await readStep(page, 3);
    await expect(activeName(page)).toHaveText("Pengembangan");
    await page.getByRole("link", { name: "English" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(names(page)).toHaveText(steps.en);
    for (const index of [3, 4]) {
      await readStep(page, index);
      await expect(activeName(page)).toHaveText(steps.en[index]!);
    }
  });

  test("keyboard focus stays visible while passing the sticky column", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "Safari skips links by default");
    await page.goto("/id");
    await expect(activeName(page)).toHaveCount(1);
    const before = page.locator("main > section").nth(2).getByRole("link").last();
    const after = page.locator("main > section").nth(6).locator("summary").first();
    const uncovered = () =>
      page.evaluate(() => {
        const focused = document.activeElement!;
        const { x, y, width, height } = focused.getBoundingClientRect();
        return focused.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      });
    await before.focus();
    for (const [key, target] of [
      ["Tab", after],
      ["Shift+Tab", before],
    ] as const) {
      await page.keyboard.press(key);
      await expect(target).toBeFocused();
      await expect(target).toBeInViewport({ ratio: 1 });
      await expect.poll(uncovered).toBe(true);
    }
  });

  test("leaving the page stops the list, returning starts it again", async ({ page }) => {
    await page.goto("/id");
    for (let round = 0; round < 2; round++) {
      await readStep(page, 2);
      await expect(activeName(page)).toHaveText("Kickoff");
      await names(page).evaluateAll((left) => Object.assign(window, { left }));
      await page
        .getByRole("navigation", { name: "Navigasi utama" })
        .getByRole("link", { name: "Layanan" })
        .click();
      await expect(page).toHaveURL(/\/id\/services$/);
      // A trigger that stayed behind would mark a name while this page scrolls.
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      const marked = await page.evaluate(() =>
        (window as unknown as { left: Element[] }).left.map((name) =>
          name.hasAttribute("data-active"),
        ),
      );
      expect(marked).toEqual(Array(6).fill(false));
      await page.goBack();
      await expect(page).toHaveURL(/\/id$/);
      await expect(names(page)).toHaveText(steps.id);
    }
  });

  test("reduced motion shows every step and marks none", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/id", { waitUntil: "networkidle" });
    for (const index of [0, 5]) {
      await readStep(page, index);
      await expect(processSection(page).locator("ol > li").nth(index)).toBeInViewport({ ratio: 1 });
      await expect(names(page)).toHaveText(steps.id);
      await expect(activeName(page)).toHaveCount(0);
    }
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("every step is there and none is marked", async ({ page }) => {
      await page.goto("/id");
      await expect(processSection(page).getByRole("heading", { level: 3 })).toHaveText(steps.id);
      for (const text of await processSection(page).locator("ol :is(h3, p)").all()) {
        await expect(text).toBeVisible();
      }
      await expect(activeName(page)).toHaveCount(0);
    });
  });
});

test("the title moves when the page is reached through a link", async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector("h1 > *")) document.documentElement.dataset.split = "";
    }).observe(document, { childList: true, subtree: true });
  });
  // A page with effects, so that GSAP is there before the title.
  await page.goto("/id/dev/motion");
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    delete document.documentElement.dataset.split;
    (window as unknown as { next: { router: { push(url: string): void } } }).next.router.push(
      "/id",
    );
  });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Perluas Batas Digital Anda.");
  await expect(page.locator("html")).toHaveAttribute("data-split");
});

test("the title is visible from the first frame and ends as plain text", async ({ page }) => {
  await page.addInitScript(() => {
    const hidden: string[] = [];
    Object.assign(window, { hidden });
    const look = () => {
      for (const node of document.querySelectorAll("h1, h1 *")) {
        const { opacity, visibility } = getComputedStyle(node);
        if (opacity !== "1" || visibility !== "visible") hidden.push(node.outerHTML);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto("/id");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Perluas Batas Digital Anda.");
  await page.waitForTimeout(1500);
  await expect(title.locator("> *")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { hidden: string[] }).hidden)).toEqual([]);
});
