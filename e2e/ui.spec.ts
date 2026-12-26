import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Overlays are checked after their entrance, axe would read half-faded colors otherwise.
const settle = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => {})),
    ).then(() => {}),
  );

// Radix menus put aria-hidden on the page behind them and keep Tab inside. axe only knows that
// pattern for dialogs, and reports the page as focusable, without a heading and without landmarks.
const behindMenu = ["aria-hidden-focus", "page-has-heading-one", "region"];

const expectAccessible = async (page: Page, disabledRules: string[] = []) => {
  await settle(page);
  const { violations } = await new AxeBuilder({ page }).disableRules(disabledRules).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([]);
};

for (const theme of ["light", "dark"]) {
  test(`components pass axe in ${theme}, with overlays open`, async ({ page }) => {
    await page.goto("/id/dev/ui");
    if (theme === "dark") await page.getByRole("button", { name: "Ganti tema" }).click();
    await expect(page.locator("html")).toHaveClass(
      theme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/,
    );
    await expectAccessible(page);

    await page.getByRole("button", { name: "Buka sheet" }).click();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "Pilih bahasa" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expectAccessible(page, behindMenu);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);

    await page.locator("#service").click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expectAccessible(page, behindMenu);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);

    await page.getByRole("button", { name: "Toast gagal" }).click();
    await expect(page.getByText("Kiriman gagal.")).toBeVisible();
    await expectAccessible(page);
  });
}

test("controls work with the keyboard and return focus", async ({ page }) => {
  await page.goto("/id/dev/ui");

  const sheet = page.getByRole("button", { name: "Buka sheet" });
  await sheet.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog").locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeFocused();

  const language = page.getByRole("button", { name: "Pilih bahasa" });
  await language.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "Bahasa Indonesia" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  // Radix moves the focus in a timeout.
  await expect(page.getByRole("menuitemradio", { name: "English" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(language).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "English" })).toBeChecked();
  await page.keyboard.press("Escape");

  const service = page.locator("#service");
  await service.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "Software custom" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Konsultasi IT" })).toBeFocused();
  // Skips the disabled third option.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Infrastruktur cloud" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(service).toHaveText("Infrastruktur cloud");
  await expect(service).toBeFocused();
  await expect(service).toHaveCSS("outline-width", "2px");

  await page.locator("#consent").press("Space");
  await expect(page.locator("#consent")).toBeChecked();

  const question = page.getByRole("button", { name: /Dengan siapa/ });
  await question.press("Enter");
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/Langsung dengan lead engineer/)).toBeVisible();
});

test("enabled controls have a 44px touch target and the page never scrolls sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/id/dev/ui");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Komponen UI");
  // Radix sends a hidden input with each checkbox. Outside a form it goes away on hydration.
  await expect(page.locator("main input[type=checkbox]:not(form *)")).toHaveCount(0);

  const small = await page
    // Links inside a sentence and the hidden inputs of Radix are not targets of their own.
    .locator("main :is(a:not(label a), button, input:not([aria-hidden]), textarea):visible")
    .evaluateAll((controls) =>
      controls.flatMap((control) => {
        const box = control.getBoundingClientRect();
        // The checkbox grows its target with a pseudo-element.
        const inset = parseFloat(getComputedStyle(control, "::after").top) || 0;
        const border = inset ? control.clientTop : 0;
        const grow = -2 * (inset + border);
        const size = Math.min(box.width, box.height) + grow;
        return size < 44 ? [`${control.id || control.textContent}: ${size}`] : [];
      }),
    );
  expect(small).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a loading button keeps the focus", async ({ page }) => {
  await page.goto("/id/dev/ui");
  const button = page.getByRole("button", { name: "Mengirim" }).first();
  await button.focus();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-disabled", "true");
});

test("the close button stays in view when the sheet scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 200 });
  await page.goto("/id/dev/ui");
  await page.getByRole("button", { name: "Buka sheet" }).click();
  const last = page.getByRole("dialog").getByRole("button", { name: "Insight" });
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(page.getByRole("button", { name: "Tutup menu" })).toBeInViewport({ ratio: 1 });
});
