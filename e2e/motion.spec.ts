import { readdirSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const url = "/id/dev/motion";
const wide = { width: 1440, height: 900 };
const narrow = { width: 390, height: 844 };

const chunkDir = ".next/static/chunks";
const gsapChunks = readdirSync(chunkDir).filter(
  (file) => file.endsWith(".js") && readFileSync(`${chunkDir}/${file}`, "utf8").includes("gsap"),
);
const isGsap = (address: URL) => gsapChunks.some((file) => address.pathname.endsWith(file));

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const progress = (page: Page) => page.locator("main [aria-hidden].fixed");
const bodyLinks = (page: Page) => page.getByRole("link", { name: /^Tautan/ });

const scrollToMiddle = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => element.scrollIntoView({ block: "center" }));

/** Resolves once the effects run, the magnetic listener aside. */
const effectsReady = (page: Page) =>
  expect(page.locator("[data-testid=wide] path").first()).toHaveCSS("opacity", "0");

async function expectEverythingVisible(page: Page) {
  const texts = page.locator("main :is(h1, h2, h3, p, a, button)");
  expect(await texts.count()).toBeGreaterThan(12);
  for (const text of await texts.all()) {
    await expect(text).toBeVisible();
    await expect(text).toHaveCSS("opacity", "1");
  }
  await expectLinesComplete(page);
}

async function expectLinesComplete(page: Page) {
  for (const path of await page.locator("svg[data-testid] path").all()) {
    await expect(path).toHaveCSS("opacity", "1");
    await expect(path).toHaveCSS("stroke-dasharray", "none");
  }
}

test("GSAP is its own chunk and not in the first load of the home page", async ({ request }) => {
  expect(gsapChunks.length).toBeGreaterThan(0);
  const html = await (await request.get("/id")).text();
  expect(html).toContain("/_next/static/chunks/");
  for (const chunk of gsapChunks) expect(html).not.toContain(chunk);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("everything is visible", async ({ page }) => {
    await page.goto(url);
    await expectEverythingVisible(page);
  });
});

test("reduced motion shows everything and never downloads GSAP", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => {
    if (isGsap(new URL(request.url()))) requested.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "networkidle" });
  await expectEverythingVisible(page);
  await expect(page.locator("main ul > li").first()).toHaveCSS("position", "static");
  await scrollToMiddle(page, "main ul");
  expect(await progress(page).evaluate((bar) => bar.getBoundingClientRect().width)).toBe(0);
  expect(requested).toEqual([]);
});

test("a chunk that fails to load leaves the page as it is", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  let blocked = 0;
  await page.route(isGsap, (route) => {
    blocked++;
    return route.abort();
  });
  await page.goto(url, { waitUntil: "networkidle" });
  expect(blocked).toBeGreaterThan(0);
  await expectEverythingVisible(page);
  expect(errors).toEqual([]);
});

test("the heading does not jump when GSAP arrives late", async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector("h1 > *")) document.documentElement.dataset.split = "";
    }).observe(document, { childList: true, subtree: true });
  });
  await page.route(isGsap, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.goto(url);
  await effectsReady(page);
  await expect(page.locator("html")).not.toHaveAttribute("data-split");
});

test("the heading keeps its name and ends as plain text", async ({ page }) => {
  await page.goto(url);
  const name = "Judul panjang ini naik per baris satu kali saat halaman dimuat";
  await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
  await effectsReady(page);
  await expect(heading(page).locator("> *")).toHaveCount(0);
  await expect(heading(page)).toHaveText(name);
  await expect(heading(page)).not.toHaveAttribute("aria-label");
});

test("layout shift stays below 0.1", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium reports layout shifts");
  await page.addInitScript(() => {
    const total = { value: 0 };
    Object.assign(window, { layoutShift: total });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) total.value += (entry as never)["value"];
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(url);
  await effectsReady(page);
  for (const selector of ["main svg >> nth=0", "main ul", "footer"]) {
    await page.locator(selector).evaluate((element) => element.scrollIntoView());
    await page.waitForTimeout(400);
  }
  const shift = await page.evaluate(
    () => (window as unknown as { layoutShift: { value: number } }).layoutShift.value,
  );
  test.info().annotations.push({ type: "CLS", description: String(shift) });
  expect(shift).toBeLessThan(0.1);
});

test("lines are drawn once and survive resizing", async ({ page }) => {
  await page.setViewportSize(wide);
  await page.goto(url);
  await effectsReady(page);

  // Before the start: the narrow variant takes over and is the one that gets drawn.
  await page.setViewportSize(narrow);
  await scrollToMiddle(page, "[data-testid=narrow]");
  await expect(page.locator("[data-testid=narrow] path").first()).not.toHaveCSS(
    "stroke-dasharray",
    "none",
  );
  // During the drawing.
  await page.setViewportSize(wide);
  await expectLinesComplete(page);
  await page.setViewportSize(narrow);
  await expectLinesComplete(page);
  await page.setViewportSize(wide);

  await expect(heading(page).locator("> *")).toHaveCount(0);
  await page.locator("main ul").evaluate((list) => list.scrollIntoView({ block: "end" }));
  await expect
    .poll(() => progress(page).evaluate((bar) => bar.getBoundingClientRect().width))
    .toBeGreaterThan(wide.width / 2);
  await page.evaluate(() => scrollTo(0, 0));
  await expect
    .poll(() => progress(page).evaluate((bar) => bar.getBoundingClientRect().width))
    .toBe(0);
});

test("lines on screen at scroll position 0 are drawn without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1600 });
  // Removes the spacers on the test page.
  await page.addInitScript(() => {
    // Lines already seen for 300ms stay as they are. A slow machine takes longer to load GSAP.
    performance.getEntriesByName = () => [];
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(".h-dvh { display: none }");
    document.adoptedStyleSheets = [sheet];
    // Recorded, because the drawing can be over before a busy machine looks at it.
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        const path = target as SVGElement;
        if (path.style.strokeDasharray && path.closest("[data-testid=wide]"))
          document.documentElement.dataset.drawn = "";
      }
    }).observe(document, { attributeFilter: ["style"], subtree: true });
  });
  await page.goto(url);
  await expect(page.locator("[data-testid=wide] path").last()).toBeInViewport();
  await expect(page.locator("html")).toHaveAttribute("data-drawn");
  await expectLinesComplete(page);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("lines start on time after the content above has changed height", async ({ page }) => {
  await page.setViewportSize(wide);
  await page.goto(url);
  await effectsReady(page);
  await page
    .locator("main .h-dvh")
    .first()
    .evaluate((spacer) => spacer.remove());
  await scrollToMiddle(page, "[data-testid=wide]");
  await expectLinesComplete(page);
});

test("icons next to a diagram are not hidden, and print shows every line", async ({ page }) => {
  await page.goto(url);
  await effectsReady(page);
  await expect(page.locator("[data-testid=icon] path")).toHaveCSS("opacity", "1");
  await page.emulateMedia({ media: "print" });
  await expectLinesComplete(page);
});

test("the reading position follows an article that grows", async ({ page }) => {
  await page.setViewportSize(wide);
  await page.goto(url);
  await effectsReady(page);
  const width = () => progress(page).evaluate((bar) => bar.getBoundingClientRect().width);
  await page.locator("main ul").evaluate((list) => list.scrollIntoView({ block: "end" }));
  await expect.poll(width).toBeGreaterThan(wide.width * 0.8);
  await page.locator("main ul").evaluate((list) => (list.style.paddingBottom = "3000px"));
  await expect.poll(width).toBeLessThan(wide.width * 0.6);
});

test("the heading also moves when the page is reached through a link", async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector("h1 > *")) document.documentElement.dataset.split = "";
    }).observe(document, { childList: true, subtree: true });
  });
  // Puts GSAP in the cache. A slow download is a reason to stay still, which is another test.
  await page.goto(url);
  await effectsReady(page);
  await page.goto("/id/dev/ui");
  await page.waitForTimeout(500);
  await expect(page.locator("html")).not.toHaveAttribute("data-split");
  // No link leads here from a page without effects, so this uses the router of Next.
  await page.evaluate((href) => {
    const next = (window as unknown as { next: { router: { push(url: string): void } } }).next;
    next.router.push(href);
  }, url);
  await expect(heading(page)).toHaveText(/^Judul panjang/);
  await expect(page.locator("html")).toHaveAttribute("data-split");
});

test("a non-scaling line is hidden completely before it is drawn", async ({ page }) => {
  await page.setViewportSize(wide);
  await page.goto(url);
  await effectsReady(page);
  const path = page.locator("[data-testid=wide] path").last();
  await scrollToMiddle(page, "[data-testid=wide]");
  // The straight line is as long on screen as the SVG is wide, not 100 like its path.
  await expect
    .poll(() => path.evaluate((line) => parseFloat(getComputedStyle(line).strokeDasharray)))
    .toBeGreaterThanOrEqual(1120);
  await expectLinesComplete(page);
});

test("leaving the page removes every effect, returning starts them again", async ({ page }) => {
  await page.goto(url);
  for (let round = 0; round < 3; round++) {
    await effectsReady(page);
    await page.evaluate(() => {
      const nodes = document.querySelectorAll("[role=img] path, main [aria-hidden].fixed");
      Object.assign(window, { left: [...nodes] });
    });
    await page.getByRole("link", { name: "Ke komponen UI" }).click();
    await expect(heading(page)).toHaveText("Komponen UI");
    // A trigger that stayed behind would write to its element while this page scrolls.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    const styles = await page.evaluate(() =>
      (window as unknown as { left: Element[] }).left.map((node) => node.getAttribute("style")),
    );
    expect(styles).toHaveLength(6);
    expect(styles.filter(Boolean)).toEqual([]);
    await page.goBack();
    await expect(heading(page)).toHaveText(/^Judul panjang/);
    await page.evaluate(() => scrollTo(0, 0));
  }
});

test("a focused link in a covered card is brought into view", async ({ page, browserName }) => {
  await page.setViewportSize(wide);
  await page.goto(url);
  const cards = page.locator("main ul > li");
  await expect(cards.first()).toHaveCSS("position", "sticky");

  const uncovered = (name: string) =>
    page.getByRole("link", { name }).evaluate((link) => {
      const { x, y, width, height } = link.getBoundingClientRect();
      return link.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
  // Until the last card covers the others.
  await cards.last().evaluate((card) => scrollBy(0, card.getBoundingClientRect().top - 100));
  await expect.poll(() => uncovered("Tautan pertama")).toBe(false);

  await bodyLinks(page).last().focus();
  // Safari skips links with Tab by default.
  const back = browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab";
  for (const name of ["Tautan kedua", "Tautan pertama"]) {
    await page.keyboard.press(back);
    await expect(page.getByRole("link", { name })).toBeFocused();
    await expect.poll(() => uncovered(name)).toBe(true);
  }
});

test("a mouse click still lands after keyboard focus in the cards", async ({ page }) => {
  await page.setViewportSize(wide);
  await page.goto(url);
  const cards = page.locator("main ul > li");
  await cards.last().evaluate((card) => scrollBy(0, card.getBoundingClientRect().top - 100));
  // A key press first, so that the browser shows the focus.
  await page.keyboard.press("Shift");
  await bodyLinks(page).nth(1).focus();
  await expect(cards.first()).toHaveCSS("position", "static");
  await bodyLinks(page).first().click();
  await expect(page).toHaveURL(/#main$/);
});

test("the magnetic button moves at most 6px, for a mouse only", async ({ page, isMobile }) => {
  await page.goto(url);
  await effectsReady(page);
  const button = page.getByRole("button", { name: "Tombol magnetik" });
  await button.scrollIntoViewIfNeeded();
  const rest = (await button.boundingBox())!;
  const moved = async () => {
    const box = (await button.boundingBox())!;
    return Math.hypot(box.x - rest.x, box.y - rest.y);
  };
  await page.mouse.move(rest.x + rest.width - 3, rest.y + 3);
  await page.waitForTimeout(400);
  if (isMobile) {
    expect(await moved()).toBe(0);
    return;
  }
  expect(await moved()).toBeGreaterThan(5);
  expect(await moved()).toBeLessThanOrEqual(6.01);
  // The pressed state of the button still works.
  await page.mouse.down();
  await expect(button).toHaveCSS("scale", "0.97");
  await page.mouse.up();
  await page.mouse.move(1, 200);
  await expect.poll(moved).toBeLessThan(0.01);
  await button.focus();
  expect(await moved()).toBeLessThan(0.01);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`motion page passes axe in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto(url);
    // While the heading is split, and after it.
    for (const wait of [0, 1200]) {
      await page.waitForTimeout(wait);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([]);
    }
  });
}
