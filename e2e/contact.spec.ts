import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const form = (page: Page) => page.locator("main form");
const service = (page: Page) => page.getByRole("combobox", { name: /Layanan yang dibutuhkan/ });
const submit = (page: Page) => page.getByRole("button", { name: "Kirim Kebutuhan Proyek" });
const failure = (page: Page) => page.locator("main [role=alert]");

// Typing before hydration is kept by the browser, but Radix controls need their scripts.
const open = async (page: Page, path = "/id/contact") => {
  await page.goto(path);
  // Not "networkidle": a link prefetch can stay open. This waits for React to own the last form.
  await page.waitForFunction(() => {
    const last = [...document.querySelectorAll("main form")].at(-1);
    return !!last && Object.keys(last).some((key) => key.startsWith("__react"));
  });
};

const expectAccessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
};

test("the whole form works with the keyboard, and keeps everything after failing", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Safari skips links by default");
  let requests = 0;
  await page.route("**/api/leads", (route) => {
    requests++;
    return route.fulfill({ status: 503, body: JSON.stringify({ code: "unavailable" }) });
  });
  await open(page);
  const tab = async (text?: string) => {
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveCSS("outline-width", "2px");
    if (text) await page.keyboard.type(text);
  };

  await page.getByRole("textbox", { name: "Nama", exact: true }).focus();
  await page.keyboard.type("Budi Santoso");
  await tab("budi@contoh.com");
  await tab("PT Contoh");
  await tab("+6281234567890");
  await tab();
  await expect(service(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option").nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(service(page)).toHaveText("Konsultasi IT dan strategi teknologi");
  await tab();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option").first()).toBeFocused();
  await page.keyboard.press("Enter");
  // Radix returns the focus in a timeout.
  await expect(page.getByRole("combobox", { name: /Perkiraan anggaran/ })).toBeFocused();
  await tab("Kami perlu sistem perawatan mesin untuk pabrik.");
  await tab();
  await page.keyboard.press("Space");
  await tab();
  await expect(page.locator(":focus")).toHaveText("Kebijakan Privasi");
  // The Turnstile widget has tab stops of its own before the button.
  for (let stop = 0; stop < 5; stop++) {
    if (await submit(page).evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(submit(page)).toBeFocused();
  await expect(failure(page)).toHaveCount(0);
  await page.keyboard.press("Enter");

  await expect(failure(page)).toContainText("Pesan belum terkirim");
  await expect(failure(page)).toContainText("Form sedang tidak bisa menerima pesan");
  await expect(failure(page).getByRole("link")).toHaveCount(2);
  await expect(submit(page)).toBeFocused();
  // A second attempt keeps everything too.
  await page.keyboard.press("Enter");
  await expect.poll(() => requests).toBe(2);
  await expect(failure(page)).toContainText("Pesan belum terkirim");
  const sent = await form(page).evaluate((element) =>
    Object.fromEntries(new FormData(element as HTMLFormElement)),
  );
  expect(sent).toEqual({
    name: "Budi Santoso",
    email: "budi@contoh.com",
    company: "PT Contoh",
    phone: "+6281234567890",
    service: "it-consulting",
    budget: "under-15m",
    message: "Kami perlu sistem perawatan mesin untuk pabrik.",
    consent: "on",
    website: "",
  });
  expect(new URL(page.url()).search).toBe("");
});

test("?service= chooses a service until the visitor picks another", async ({ page }) => {
  await open(page, "/id/contact?service=cloud-infrastructure");
  await expect(service(page)).toHaveText("Kubernetes dan infrastruktur cloud");
  await service(page).click();
  await page.getByRole("option", { name: "Desain UI/UX dan produk" }).click();
  await submit(page).click();
  await expect(failure(page)).toBeVisible();
  await expect(service(page)).toHaveText("Desain UI/UX dan produk");

  for (const value of ["nope", "", "constructor"]) {
    await open(page, `/id/contact?service=${value}`);
    await expect(service(page)).toHaveText("Pilih layanan");
  }
});

test("?service= also works after a client navigation", async ({ page }) => {
  await page.goto("/id");
  await page.waitForFunction(() => "next" in window);
  await page.waitForLoadState("load");
  await page.evaluate(() =>
    (window as unknown as { next: { router: { push(href: string): void } } }).next.router.push(
      "/id/contact?service=it-consulting",
    ),
  );
  await expect(service(page)).toHaveText("Konsultasi IT dan strategi teknologi");
});

test("the preselected service stays when the query goes away", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/id/contact?service=it-consulting");
  const chosen = "Konsultasi IT dan strategi teknologi";
  await expect(service(page)).toHaveText(chosen);
  await page.getByRole("banner").getByRole("link", { name: "Mulai Proyek Anda" }).click();
  await expect(page).toHaveURL(/\/id\/contact$/);
  await submit(page).click();
  await expect(failure(page)).toBeVisible();
  await expect(service(page)).toHaveText(chosen);
});

test("after going back the form sends exactly what it shows", async ({ page }) => {
  await open(page);
  await page.getByRole("checkbox").click();
  await service(page).click();
  await page.getByRole("option").first().click();
  await submit(page).click();
  await expect(failure(page)).toBeVisible();
  await page.goto("/id/services");
  await page.goBack();
  await expect(submit(page)).toBeEnabled();
  const shown = {
    consent: (await page.getByRole("checkbox").getAttribute("aria-checked")) === "true",
    service: (await service(page).textContent()) !== "Pilih layanan",
  };
  const sent = await form(page).evaluate((element) => {
    const data = new FormData(element as HTMLFormElement);
    return { consent: data.has("consent"), service: !!data.get("service") };
  });
  expect(sent).toEqual(shown);
});

test("a long message scrolls inside its field", async ({ page }) => {
  await open(page);
  const message = page.locator("main [name=message]");
  await message.fill("x".repeat(4000));
  expect((await message.boundingBox())!.height).toBeLessThanOrEqual(384);
});

test("fields say what they expect", async ({ page }) => {
  await open(page);
  for (const [name, attributes] of Object.entries({
    name: { autocomplete: "name", maxlength: "100" },
    email: { autocomplete: "email", inputmode: "email", type: "email", maxlength: "254" },
    company: { autocomplete: "organization", maxlength: "120" },
    phone: { autocomplete: "tel", inputmode: "tel", type: "tel" },
    message: { maxlength: "4000" },
  })) {
    for (const [attribute, value] of Object.entries(attributes)) {
      await expect(page.locator(`main [name=${name}]`)).toHaveAttribute(attribute, value);
    }
  }
  await expect(form(page)).toHaveAttribute("method", "post");
  await expect(page.locator("main :is(input, textarea)[required]:not([aria-hidden])")).toHaveCount(
    3,
  );
  await expect(service(page)).toHaveAttribute("aria-required", "true");
  await expect(page.getByRole("checkbox")).toHaveAttribute("aria-required", "true");
});

test("the direct contacts are there without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/id/contact");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "+62 857-2345-8828" })).toBeVisible();
  await expect(main.getByRole("link", { name: "info@xynhub.com" })).toBeVisible();
  await expect(main.getByText("Surakarta, Jawa Tengah")).toBeVisible();
  for (const name of ["name", "email", "message"]) {
    await expect(page.locator(`main [name=${name}]`)).toBeVisible();
  }
  // Playwright's text selectors skip <noscript>.
  const notice = main.locator("noscript p");
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("Form ini butuh JavaScript.");
  // Sending would only reload the page and lose what was typed.
  await expect(submit(page)).toBeDisabled();
  await page.locator("main [name=name]").fill("Budi");
  await page.locator("main [name=name]").press("Enter");
  await expect(page.locator("main [name=name]")).toHaveValue("Budi");
  await context.close();
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const locale of ["id", "en"]) {
    test(`contact and every form state pass axe in ${colorScheme}, ${locale}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await open(page, `/${locale}/contact`);
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
      await expectAccessible(page);
      await form(page)
        .getByRole("button", { name: /Kirim|Send/ })
        .click();
      await expect(failure(page)).toBeVisible();
      await expectAccessible(page);

      await open(page, `/${locale}/dev/ui`);
      await expect(page.locator("[data-lead]")).toHaveCount(5);
      await expectAccessible(page);
    });
  }
}

test("the states on /dev/ui are connected to their fields and steal no focus", async ({ page }) => {
  await open(page, "/id/dev/ui");
  await expect(page.locator(":focus")).toHaveCount(0);

  const invalid = page.locator("[data-lead=invalid]");
  await expect(invalid.getByText("7 isian perlu diperbaiki.")).toBeVisible();
  await expect(invalid.locator("[aria-invalid=true]:not([aria-hidden])")).toHaveCount(7);
  await expect(
    invalid.getByRole("textbox", { name: "Email", exact: true }),
  ).toHaveAccessibleDescription(
    "Balasan kami dikirim ke alamat ini. Tulis email lengkap, misalnya nama@contoh.com.",
  );

  const sending = page.locator("[data-lead=sending]");
  const button = sending.getByRole("button", { name: "Mengirim pesan" });
  await sending.getByRole("textbox", { name: "Nama", exact: true }).fill("Budi");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(sending.getByRole("textbox", { name: "Nama", exact: true })).toHaveValue("Budi");

  await expect(page.locator("[data-lead=sent]")).toContainText("Pesan Anda terkirim");
  await expect(page.locator("[data-lead=sent] form")).toHaveCount(0);
});

test("a success takes the focus", async ({ page }) => {
  await open(page, "/id/dev/ui");
  const first = page.locator("[data-lead]").first();
  await first.getByRole("button", { name: "Kirim Kebutuhan Proyek" }).press("Enter");
  await expect(first.getByRole("group", { name: "Pesan Anda terkirim" })).toBeFocused();
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`fits ${width}px: no sideways scroll, broken title words or small targets`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of ["id", "en"]) {
      // The longest options, which have to be cut off instead of widening the page.
      for (const option of ["cloud-infrastructure", "it-consulting"]) {
        await open(page, `/${locale}/contact?service=${option}`);
        await expect(page.getByRole("combobox").first()).toHaveText(/Kubernetes|IT/);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      }
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      await form(page)
        .getByRole("button", { name: /Kirim|Send/ })
        .click();
      await expect(failure(page)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

      // A word drawn on more than one line was cut.
      const cut = await page.locator("main :is(h1, h2)").evaluateAll((headings) =>
        headings.flatMap((heading) => {
          const text = heading.firstChild as Text;
          return [...text.data.matchAll(/\S+/g)].flatMap(({ 0: word, index }) => {
            const range = document.createRange();
            range.setStart(text, index);
            range.setEnd(text, index + word.length);
            return range.getClientRects().length > 1 ? [word] : [];
          });
        }),
      );
      expect(cut).toEqual([]);

      const small = await page
        .locator("main :is(a:not(label a), button, input:not([aria-hidden]), textarea):visible")
        .evaluateAll((all) =>
          all.flatMap((item) => {
            // The checkbox grows its 24px box with a pseudo-element.
            const grown = -2 * (parseFloat(getComputedStyle(item, "::after").top) || 0);
            const height = item.getBoundingClientRect().height + grown;
            return height < 44 ? [`${item.textContent}: ${height}`] : [];
          }),
        );
      expect(small).toEqual([]);
    }
  });
}

test("metadata names the page and both languages", async ({ page, baseURL }) => {
  await page.goto("/en/contact");
  await expect(page).toHaveTitle(/Contact Us/);
  const path = async (selector: string) =>
    new URL((await page.locator(selector).getAttribute("href"))!, baseURL).pathname;
  expect(await path("link[rel=canonical]")).toBe("/en/contact");
  expect(await path("link[hreflang=id]")).toBe("/id/contact");
});
