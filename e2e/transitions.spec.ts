import { readdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const detail = "/id/work/retail-pos";
const article = `/id/insights/${
  (
    JSON.parse(readFileSync("src/server/mock/fixtures/articles.id.json", "utf8")) as {
      slug: string;
    }[]
  )[0]!.slug
}`;

const chunkDir = ".next/static/chunks";
const gsapChunks = readdirSync(chunkDir).filter(
  (file) => file.endsWith(".js") && readFileSync(`${chunkDir}/${file}`, "utf8").includes("gsap"),
);

type Animated = { pseudo: string; keys: string[]; duration: number };
type Log = { transitions: Animated[][] };

/** Records what every view transition animates. */
async function record(page: Page) {
  await page.addInitScript(() => {
    const log: Animated[][] = [];
    Object.assign(window, { transitions: log });
    const native = document.startViewTransition?.bind(document);
    if (!native) return;
    document.startViewTransition = (options) => {
      const transition = native(options);
      transition.ready.then(
        () =>
          log.push(
            document.getAnimations().flatMap((animation) => {
              const effect = animation.effect as KeyframeEffect;
              // Without the overlay itself, which React shrinks in no time.
              if (!effect.pseudoElement?.startsWith("::view-transition-")) return [];
              return {
                pseudo: effect.pseudoElement,
                keys: effect.getKeyframes().flatMap((frame) => Object.keys(frame)),
                duration: Number(effect.getTiming().duration),
              };
            }),
          ),
        () => {},
      );
      return transition;
    };
  });
}

const animated = (page: Page) => page.evaluate(() => (window as unknown as Log).transitions.flat());
const names = async (page: Page) => (await animated(page)).map(({ pseudo }) => pseudo);

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
  return errors;
}

const projectLink = (page: Page, title: string) =>
  page.getByRole("main").getByRole("link", { name: `Baca studi kasus ${title}` });
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const retail = (
  JSON.parse(readFileSync("src/server/mock/fixtures/case-studies.id.json", "utf8")) as {
    slug: string;
    title: string;
  }[]
).find(({ slug }) => slug === "retail-pos")!.title;

test("a card becomes the header of the case study", async ({ page }) => {
  const errors = collectErrors(page);
  await record(page);
  await page.goto("/id/work");
  await projectLink(page, retail).click();
  await expect(h1(page)).toHaveText(retail);
  await expect.poll(() => names(page)).toContain("::view-transition-group(case-study-retail-pos)");

  const all = await animated(page);
  // Both snapshots of the content fade, for 200ms.
  expect(all.filter(({ keys }) => keys.includes("opacity")).length).toBeGreaterThanOrEqual(2);
  // React ends what it does not need in no time.
  expect(new Set(all.map(({ duration }) => duration).filter(Boolean))).toEqual(new Set([200]));

  // The next project: its title moves to the H1, and two slugs on one page do not collide.
  await page.evaluate(() => ((window as unknown as Log).transitions.length = 0));
  const next = page.locator("main section a[aria-label^='Baca studi kasus']");
  const slug = (await next.getAttribute("href"))!.split("/").pop()!;
  await next.click();
  await expect(page).toHaveURL(new RegExp(`/id/work/${slug}$`));
  await expect.poll(() => names(page)).toContain(`::view-transition-group(case-study-${slug})`);
  expect(errors).toEqual([]);
});

test("a title on the home page moves to the case study", async ({ page }) => {
  const errors = collectErrors(page);
  await record(page);
  await page.goto("/id");
  const link = page.locator("#work-track a[href^='/id/work/']").first();
  const slug = (await link.getAttribute("href"))!.split("/").pop()!;
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/id/work/${slug}$`));
  await expect.poll(() => names(page)).toContain(`::view-transition-group(case-study-${slug})`);
  expect(errors).toEqual([]);
});

/** Holds every view transition at its start until `resume()` is called in the page. */
const freeze = (page: Page) =>
  page.addInitScript(() => {
    const native = document.startViewTransition?.bind(document);
    if (!native) return;
    document.startViewTransition = (options) => {
      const transition = native(options);
      transition.ready.then(
        () => {
          const animations = document.getAnimations().filter((animation) => {
            const { pseudoElement } = animation.effect as KeyframeEffect;
            return pseudoElement?.startsWith("::view-transition");
          });
          animations.forEach((animation) => animation.pause());
          document.documentElement.dataset.frozen = "";
          Object.assign(window, { resume: () => animations.forEach((item) => item.finish()) });
        },
        () => {},
      );
      return transition;
    };
  });

test("the header stays visible and takes clicks during a transition", async ({ page }) => {
  await freeze(page);
  await page.goto("/id/work");
  const home = page.getByRole("banner").getByRole("link").first();
  const box = (await home.boundingBox())!;
  // The page scrolls under the header, so its snapshots reach up there.
  await projectLink(page, retail).evaluate((link) => link.scrollIntoView({ block: "center" }));
  const header = () =>
    page.screenshot({ clip: { ...box, x: box.x - 2, width: box.width + 4 }, animations: "allow" });
  await projectLink(page, retail).click();
  await expect(page.locator("html")).toHaveAttribute("data-frozen");
  const during = await header();
  // The content below it is painted, by the snapshots only.
  const content = () =>
    page.screenshot({ clip: { x: 0, y: 64, width: 320, height: 500 }, animations: "allow" });
  const painted = await content();
  const hide = await page.addStyleTag({ content: "::view-transition { opacity: 0 !important }" });
  expect(painted.equals(await content())).toBe(false);
  await hide.evaluate((style) => (style as HTMLStyleElement).remove());
  await page.evaluate(() =>
    addEventListener("click", ({ target }) => {
      document.documentElement.dataset.clicked = (target as Element).closest("header a")
        ? "header"
        : "elsewhere";
    }),
  );
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator("html")).toHaveAttribute("data-clicked", "header");
  await page.evaluate(() => (window as unknown as { resume(): void }).resume());
  await expect(page).toHaveURL(/\/id$/);
  await page.evaluate(() => scrollTo(0, 0));
  expect(during.equals(await header())).toBe(true);
});

test("the closing menu is not covered by the pages below it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await record(page);
  await page.goto("/id");
  await page.getByRole("banner").getByRole("button").last().click();
  // Keeps the menu closing until the page has changed. On a busy machine it can be gone before, and
  // then nothing is left to cover and the pages may crossfade.
  await page.addStyleTag({ content: `[role="dialog"] { animation-duration: 2s !important; }` });
  await page.getByRole("dialog").getByRole("link", { name: "Tentang" }).click();
  await expect(page).toHaveURL(/\/id\/about$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // React ends what it does not need in no time.
  expect((await animated(page)).filter(({ duration }) => duration)).toEqual([]);
});

test("choosing an industry does not crossfade the page", async ({ page }) => {
  await record(page);
  await page.goto("/id/work");
  await page.getByText("Ritel", { exact: true }).first().click();
  await expect(page).toHaveURL(/industry=retail$/);
  await page.waitForTimeout(500);
  expect(await animated(page)).toEqual([]);
});

test("reduced motion fades without moving or resizing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await record(page);
  await page.goto("/id/work");
  await projectLink(page, retail).click();
  await expect(h1(page)).toHaveText(retail);
  await expect.poll(async () => (await animated(page)).length).toBeGreaterThan(0);
  const moving = (await animated(page)).filter(({ keys }) =>
    keys.some((key) => /transform|translate|scale|width|height/.test(key)),
  );
  expect(moving).toEqual([]);
  expect((await animated(page)).some(({ keys }) => keys.includes("opacity"))).toBe(true);
});

test("navigation works without view transitions", async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    delete (Document.prototype as { startViewTransition?: unknown }).startViewTransition;
  });
  await page.goto("/id/work");
  expect(await page.evaluate(() => "startViewTransition" in document)).toBe(false);
  await projectLink(page, retail).click();
  await expect(page).toHaveURL(new RegExp(`${detail}$`));
  await expect(h1(page)).toHaveText(retail);
  await page.goBack();
  await expect(page).toHaveURL(/\/id\/work$/);
  expect(errors).toEqual([]);
});

test("the back button keeps the scroll position", async ({ page }) => {
  await page.goto("/id/work");
  const link = projectLink(page, retail);
  await link.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(0);
  await link.click();
  await expect(h1(page)).toHaveText(retail);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/id\/work$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
});

test("the back button keeps the scroll position below the stack", async ({ page }) => {
  // Here the cards differ in height, so stacking them makes the page longer.
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/ecosystem");
  await expect(cards(page).first()).toHaveCSS("position", "sticky");
  await page.locator("#waitlist").evaluate((section) => section.scrollIntoView());
  const before = await page.evaluate(() => scrollY);
  for (let round = 0; round < 3; round++) {
    await page.locator("footer a[href='/en/about']").evaluate((a) => (a as HTMLElement).click());
    await expect(page).toHaveURL(/\/en\/about$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/en\/ecosystem$/);
    await expect(cards(page).first()).toHaveCSS("position", "sticky");
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const path of ["/id/about", detail, "/id/ecosystem", article]) {
    test(`${path} shows everything`, async ({ page }) => {
      await page.goto(path);
      const texts = page.locator("main :is(h1, h2, h3, p):not(noscript *, details *, form *)");
      expect(await texts.count()).toBeGreaterThan(3);
      for (const text of await texts.all()) {
        await expect(text).toBeVisible();
        await expect(text).toHaveCSS("opacity", "1");
      }
      for (const line of await page.locator("main [role=img] path:visible").all()) {
        await expect(line).toHaveCSS("opacity", "1");
        await expect(line).toHaveCSS("stroke-dasharray", "none");
      }
      for (const card of await page.locator("main ul > li").all()) {
        await expect(card).not.toHaveCSS("position", "sticky");
      }
    });
  }
});

for (const path of ["/id/about", detail]) {
  test(`${path} draws its diagram, heads after lines`, async ({ page }) => {
    await page.addInitScript(() => {
      new MutationObserver((changes) => {
        for (const { target } of changes) {
          const path = target as SVGElement;
          const root = document.documentElement.dataset;
          if (path.style.strokeDasharray) root.drawn = "";
          // A head that shows while a line is still being drawn points at nothing.
          if (path.hasAttribute?.("data-head") && path.style.opacity !== "0") {
            const lines = path.closest("svg")!.parentElement!.querySelectorAll("path");
            if ([...lines].some((line) => line.style.strokeDasharray)) root.early = "";
          }
        }
      }).observe(document, { attributeFilter: ["style"], subtree: true });
    });
    // Scrolling before GSAP is there would leave the lines as they are, on purpose.
    const errors = collectErrors(page);
    await page.goto(path, { waitUntil: "networkidle" });
    const diagram = page.locator("main [role=img]");
    await diagram.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await expect(page.locator("html")).toHaveAttribute("data-drawn");
    for (const line of await diagram.locator("path:visible").all()) {
      await expect(line).toHaveCSS("opacity", "1");
      await expect(line).toHaveCSS("stroke-dasharray", "none");
    }
    await expect(page.locator("html")).not.toHaveAttribute("data-early");
    expect(errors).toEqual([]);
    if (path === detail)
      expect(await diagram.locator("path[data-head]:visible").count()).toBeGreaterThan(0);
  });
}

test("the reading line covers the article only", async ({ page }) => {
  await page.goto(article);
  const bar = page.locator("main [aria-hidden].fixed");
  const width = () => bar.evaluate((element) => element.getBoundingClientRect().width);
  const full = await page.evaluate(() => document.documentElement.clientWidth);
  // The end of the text, not the end of the page.
  await expect.poll(width).toBe(0);
  await expect
    .poll(async () => {
      await bar.evaluate((element) => element.parentElement!.scrollIntoView({ block: "end" }));
      return width();
    })
    .toBeCloseTo(full, 0);
});

const planned = (page: Page) => page.locator("main section[data-tone=surface]").first();
const cards = (page: Page) => planned(page).locator("ul > li");

test("planned products stack, all with one height", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/id/ecosystem");
    await expect(cards(page).first()).toHaveCSS("position", "sticky");
    const heights = await cards(page).evaluateAll((items) =>
      items.map((item) => item.firstElementChild!.getBoundingClientRect().height),
    );
    expect(heights.length).toBeGreaterThan(1);
    expect(new Set(heights).size).toBe(1);
    await expect(planned(page).locator("a")).toHaveCount(0);
  }
});

test("the stack is off where a card does not fit, and comes back", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/id/ecosystem");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await expect(cards(page).first()).toHaveCSS("position", "static");
  for (const card of await cards(page).all()) {
    // Nothing is cut off inside its card.
    expect(await card.evaluate((item) => item.scrollHeight <= item.clientHeight)).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addStyleTag({ content: "html { font-size: 100% }" });
  await expect(cards(page).first()).toHaveCSS("position", "sticky");
});

test("the magnetic button of the CTA downloads GSAP for a mouse only", async ({
  page,
  isMobile,
}) => {
  const requested: string[] = [];
  page.on("request", (request) => {
    if (gsapChunks.some((file) => request.url().endsWith(file))) requested.push(request.url());
  });
  await page.goto("/id/services", { waitUntil: "networkidle" });
  if (isMobile) expect(requested).toEqual([]);
  else expect(requested.length).toBeGreaterThan(0);
});
