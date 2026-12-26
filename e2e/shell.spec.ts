import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

const finishAnimations = (page: Page) =>
  page.evaluate(() =>
    Promise.all(document.getAnimations().map(({ finished }) => finished.catch(() => {}))).then(
      () => {},
    ),
  );

const expectAccessible = async (page: Page) => {
  await finishAnimations(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([]);
};

for (const colorScheme of ["light", "dark"] as const) {
  for (const locale of ["id", "en"]) {
    test(`shell passes axe in ${colorScheme}, ${locale}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize(desktop);
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
      await expectAccessible(page);

      await page.goto(`/${locale}/missing`);
      // Next sends an empty document for notFound() and renders it in the browser.
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectAccessible(page);

      await page.setViewportSize(phone);
      await page.getByRole("button", { name: /Buka menu|Open menu/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectAccessible(page);
    });
  }
}

test("the skip link is the first focus stop and moves the focus to the content", async ({
  page,
}) => {
  await page.goto("/id");
  const skip = page.getByRole("link", { name: "Langsung ke konten" });
  // Not the Tab key: Safari skips links by default.
  expect(
    await page.evaluate(() => document.querySelector("a, button, [tabindex]")?.textContent),
  ).toBe("Langsung ke konten");
  await skip.focus();
  await expect(skip).toBeInViewport({ ratio: 1 });
  expect((await skip.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("the header works with the Tab key alone", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari skips links by default");
  await page.setViewportSize(desktop);
  await page.goto("/id");
  const names = [
    "Langsung ke konten",
    "XYN, ke beranda",
    "Layanan",
    "Portofolio",
    "Tentang",
    "Insight",
    "English",
    "Aktifkan tema gelap",
    "Mulai Proyek Anda",
  ];
  for (const name of names) {
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAccessibleName(name);
    await expect(page.locator(":focus")).toHaveCSS("outline-width", "2px");
  }
});

test("the header offers the contact page on a phone", async ({ page }) => {
  for (const [width, locale, name] of [
    [320, "id", "Mulai Proyek Anda"],
    [320, "en", "Start Your Project"],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/${locale}`);
    await expect(page.getByRole("banner").getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  }
});

test("the mobile menu closes on Escape, navigation and back", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/id");
  const trigger = page.getByRole("button", { name: "Buka menu" });
  const dialog = page.getByRole("dialog", { name: "Menu" });

  await trigger.press("Enter");
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(dialog.getByRole("link", { name: "Mulai Proyek Anda" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "English" })).toBeVisible();
  await dialog.getByRole("link", { name: "Portofolio" }).click();
  await expect(page).toHaveURL(/\/id\/work$/);
  await expect(dialog).toHaveCount(0);

  await trigger.click();
  await expect(dialog.getByRole("link", { name: "Portofolio" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.goBack();
  await expect(page).toHaveURL(/\/id$/);
  await expect(dialog).toHaveCount(0);
});

test("the open menu focuses a visible control and closes when it no longer applies", async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto("/id");
  const trigger = page.getByRole("button", { name: "Buka menu" });
  const dialog = page.getByRole("dialog", { name: "Menu" });
  await page.evaluate(() => {
    window.location.hash = "main";
  });

  await trigger.press("Enter");
  await expect(dialog.getByRole("button", { name: "Tutup menu" })).toBeFocused();
  await finishAnimations(page);
  await expect(dialog.locator(":focus")).toBeInViewport({ ratio: 1 });
  await page.goBack();
  await expect(page).toHaveURL(/\/id$/);
  await expect(dialog).toHaveCount(0);

  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.setViewportSize(desktop);
  await expect(dialog).toHaveCount(0);
});

test("focus rings on the CTA band are white", async ({ page }) => {
  await page.goto("/id");
  const link = page.getByRole("main").getByRole("link", { name: "Chat WhatsApp" });
  await link.focus();
  await expect(link).toHaveCSS("outline-width", "2px");
  await expect(link).toHaveCSS("outline-color", "rgb(255, 255, 255)");
});

test("the language link keeps the path, query and hash", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/id/work/retail-pos?industri=retail#dampak");
  const nav = page.getByRole("navigation", { name: "Navigasi utama" });
  await expect(nav.locator("[aria-current]")).toHaveText("Portofolio");

  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/work\/retail-pos\?industri=retail#dampak$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "POS System for a Retail Business",
  );
  await expect(page).toHaveTitle("POS System for a Retail Business | XYN");
});

test("the theme follows the system until it is changed, and survives a reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  const html = page.locator("html");

  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize(desktop);
  await page.goto("/id");
  await expect(html).toHaveClass(/\blight\b/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveClass(/\bdark\b/);
  await page.emulateMedia({ colorScheme: "light" });

  await page.getByRole("button", { name: "Aktifkan tema gelap" }).click();
  await expect(html).toHaveClass(/\bdark\b/);

  // Before React runs, so a stored theme never flashes.
  await page.addInitScript(() =>
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.dataset.early = document.documentElement.className;
    }),
  );
  await page.reload();
  await expect(html).toHaveAttribute("data-early", /\bdark\b/);
  await page.getByRole("button", { name: "Aktifkan tema terang" }).click();
  await expect(html).toHaveClass(/\blight\b/);
  expect(errors.filter((text) => !text.includes("404"))).toEqual([]);
});

test("a 404 page never paints in the wrong theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    const check = () => {
      if (!document.querySelector("h1")) return requestAnimationFrame(check);
      document.documentElement.dataset.first = document.documentElement.className;
    };
    check();
  });
  await page.goto("/id/missing");
  await expect(page.locator("html")).toHaveAttribute("data-first", /\bdark\b/);
});

test("the shell fits a phone with 200% text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  const zoom = () => page.addStyleTag({ content: "html { font-size: 200% }" });
  for (const path of ["/id", "/id/missing"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await zoom();
    expect(await width()).toBe(320);
  }
  await page.goto("/id/dev/ui");
  await page.getByRole("button", { name: "Picu error" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Konten gagal dimuat");
  await zoom();
  expect(await width()).toBe(320);
});

test("the header does not move when the theme loads or changes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize(desktop);
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  const boxes = () =>
    page
      .locator("header :is(a, button):visible")
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()));

  // Holds the scripts back, to measure the page as it is before React runs.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/id", { waitUntil: "commit" });
  await expect(page.getByRole("contentinfo")).toBeVisible();
  // Not fonts.ready, which WebKit keeps pending until the held scripts have loaded.
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe("loaded");
  const dark = await boxes();
  release();
  await page.waitForLoadState("networkidle");
  expect(await boxes()).toEqual(dark);
  expect(dark.length).toBeGreaterThan(5);
  await page.getByRole("button", { name: "Aktifkan tema terang" }).click();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  expect(await boxes()).toEqual(dark);
});

for (const [width, locale] of [
  [320, "id"],
  [390, "id"],
  [768, "id"],
  [1024, "id"],
  [1024, "en"],
] as const) {
  test(`no sideways scroll or broken words at ${width}px in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    // The title of the home page is split into lines while it moves.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of [`/${locale}`, `/${locale}/missing`]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      // A word that spans two lines has more than one client rect.
      const broken = await page.locator(":is(h1, h2)").evaluateAll((headings) =>
        headings.flatMap(({ firstChild }) =>
          [...(firstChild?.textContent ?? "").matchAll(/\S+/g)].flatMap(({ 0: word, index }) => {
            const range = document.createRange();
            range.setStart(firstChild!, index);
            range.setEnd(firstChild!, index + word.length);
            return new Set([...range.getClientRects()].map(({ top }) => top)).size > 1 ? word : [];
          }),
        ),
      );
      expect(broken).toEqual([]);
    }
  });
}

test("the error page replaces the content and keeps the shell", async ({ page }) => {
  await page.goto("/id/dev/ui");
  await page.getByRole("button", { name: "Picu error" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Konten gagal dimuat");
  await expect(page.getByRole("banner")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Coba Lagi" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Komponen UI");
});
