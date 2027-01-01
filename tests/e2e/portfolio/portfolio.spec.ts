import { expect, test } from "@playwright/test";

import { messages } from "../../../src/content/site";

test.describe("portfolio sections and interactions", () => {
  test("filters projects by tag and resets with All", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const webButton = page.locator('#suz button[data-f="web"]');
    const allButton = page.locator('#suz button[data-f=""]');

    await webButton.focus();
    await page.keyboard.press("Enter");

    await expect(webButton).toHaveAttribute("aria-pressed", "true");
    await expect(allButton).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("#p-fiksera")).toBeVisible();
    await expect(page.locator("#p-kutu")).toBeHidden();

    await allButton.focus();
    await page.keyboard.press("Space");
    await expect(allButton).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#p-kutu")).toBeVisible();
  });

  test("highlights skill projects and resets filter on skill link click", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    await page.locator('#suz button[data-f="web"]').click();
    await expect(page.locator("#p-kutu")).toBeHidden();

    const pythonBtn = page.locator("#arac button", { hasText: "Python" });
    await pythonBtn.click();
    await expect(pythonBtn).toHaveAttribute("aria-pressed", "true");

    await page.locator('#hangi a[data-p="kutu"]').click();
    await expect(page.locator('#suz button[data-f=""]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#p-kutu")).toBeVisible();
  });

  test("updates contact mailto link and copies email address", async ({ page, context, browserName }) => {
    // WebKit has no such permission: there a click is enough to write, as in Safari.
    if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/", { waitUntil: "networkidle" });

    const stajBtn = page.locator('#konu button[data-k="staj"]');
    await stajBtn.click();
    await expect(stajBtn).toHaveAttribute("aria-pressed", "true");

    await page.locator("#notum").fill("Merhaba, staj hakkında yazıyorum.");
    await expect(page.locator("#gonder")).toHaveAttribute(
      "href",
      "mailto:gokhan28012arda@gmail.com?subject=Staj&body=Merhaba%2C%20staj%20hakk%C4%B1nda%20yaz%C4%B1yorum.",
    );

    const copyBtn = page.locator("#kop");
    await copyBtn.click();
    await expect(copyBtn).toHaveText("Kopyalandı");
  });

  test("opens quick view via keyboard, closes with Escape and close button, and restores focus", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const opener = page.locator("#iletisim .ozetac");
    await opener.focus();
    await page.keyboard.press("Enter");

    const dialog = page.locator("#ozet");
    await expect(dialog).toHaveAttribute("open", "");
    await expect(dialog.locator("#ozb")).toHaveText("Gökhan Arda");

    await page.keyboard.press("Escape");
    await expect(dialog).not.toHaveAttribute("open", "");
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialog).toHaveAttribute("open", "");
    await page.locator("#ozx").click();
    await expect(dialog).not.toHaveAttribute("open", "");
    await expect(opener).toBeFocused();
  });

  test("opens quick view automatically when URL has #ozet", async ({ page }) => {
    await page.goto("/#ozet", { waitUntil: "networkidle" });
    await expect(page.locator("#ozet")).toHaveAttribute("open", "");
  });

  test("applies saved English and night mode settings and preserves them across reload", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("dil", "en");
      localStorage.setItem("gece", "1");
    });

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveClass(/night/);
    await expect(page.locator("#hak h2")).toHaveText("About me");
    await expect(page.locator("#projeler h2")).toHaveText("Projects");
    await expect(page.locator("#iletisim h2")).toHaveText("Let’s build the next machine together");

    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveClass(/night/);
    await expect(page.locator("#hak h2")).toHaveText("About me");
  });

  test("loads all demos even when IntersectionObserver is unavailable", async ({ page }) => {
    await page.addInitScript(() => {
      // @ts-expect-error simulating environment without IntersectionObserver
      delete window.IntersectionObserver;
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("#kutu")).toBeVisible();
    await expect(page.locator("#fikir")).toBeVisible();
    await expect(page.locator("#scap")).toBeVisible();
  });

  test("keeps the page and contact form working when demo chunks fail to load", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.route("**/assets/*Demo*.js", (route) => route.abort());
    await page.goto("/", { waitUntil: "networkidle" });

    for (const id of ["#hak", "#projeler", "#yetenek", "#deneyim", "#iletisim"]) {
      await page.locator(id).scrollIntoViewIfNeeded();
      await expect(page.locator(id)).toBeVisible();
    }

    await expect(page.locator("#p-tanikode ol li")).toHaveCount(4);
    await page.locator("#notum").fill("Test notu");
    await expect(page.locator("#gonder")).toHaveAttribute(
      "href",
      "mailto:gokhan28012arda@gmail.com?subject=Proje%20fikri&body=Test%20notu",
    );
    expect(pageErrors).toEqual([]);
  });

  test("reserved demo heights stay close to final heights before and after loading", async ({
    page,
  }) => {
    const ids = ["tanikode", "crewup", "robot", "fiksera", "kutu", "turnike", "smart"];
    const width = page.viewportSize()?.width ?? 430;
    const cases: readonly { w: number; lang: "tr" | "en"; limit: number }[] =
      width < 960
        ? [
            { w: 390, lang: "tr", limit: 10 },
            { w: 430, lang: "tr", limit: 10 },
            { w: 430, lang: "en", limit: 30 },
          ]
        : [
            { w: 1280, lang: "tr", limit: 10 },
            { w: 1280, lang: "en", limit: 30 },
          ];

    for (const { w, lang, limit } of cases) {
      await page.setViewportSize({ width: w, height: width < 960 ? 860 : 810 });
      let released = false;
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });

      const handler = async (route: import("@playwright/test").Route) => {
        if (!released) await gate;
        await route.continue();
      };
      await page.route("**/assets/*Demo*.js", handler);
      await page.addInitScript((l: string) => {
        if (l === "en") localStorage.setItem("dil", "en");
        else localStorage.removeItem("dil");
      }, lang);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#p-smart");
      // The saved language and the fonts both change where the lines break.
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("#hak h2")).toHaveText(messages[lang].portfolio.about.title);
      await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())).then(() => undefined));

      const measure = () =>
        page.evaluate((projectIds) => {
          const out: Record<string, number> = {};
          for (const id of projectIds) {
            const el = document.getElementById(`p-${id}`);
            out[id] = el ? Math.round(el.getBoundingClientRect().height) : 0;
          }
          return out;
        }, ids);

      const before = await measure();
      released = true;
      release();

      for (const id of ids) {
        await page.locator(`#p-${id}`).scrollIntoViewIfNeeded();
      }
      await expect(page.locator("#crew")).toBeVisible();
      await expect(page.locator("#face")).toBeVisible();
      await expect(page.locator("#fikir")).toBeVisible();
      await expect(page.locator("#kutu")).toBeVisible();
      await expect(page.locator("#turnike")).toBeVisible();
      await expect(page.locator("#scap")).toBeVisible();

      const after = await measure();
      const diffs = Object.fromEntries(ids.map((id) => [id, (after[id] ?? 0) - (before[id] ?? 0)]));
      console.log(`height diffs (${w}px ${lang}):`, diffs);

      for (const id of ids) {
        expect(
          Math.abs((after[id] ?? 0) - (before[id] ?? 0)),
          `article #p-${id} at ${w}px ${lang}`,
        ).toBeLessThanOrEqual(limit);
      }
      await page.unroute("**/assets/*Demo*.js", handler);
    }
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("prerendered HTML contains all sections and project texts", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#hak h2")).toHaveText("Hakkımda");
    await expect(page.locator("#p-tanikode h3")).toHaveText("TanıKode");
    await expect(page.locator("#p-tanikode ol li")).toHaveCount(4);
    await expect(page.locator("#p-crewup h3")).toHaveText("CrewUp");
    await expect(page.locator("#yetenek h2")).toHaveText("Yetenekler");
    await expect(page.locator("#deneyim h2")).toHaveText("Eğitim ve deneyim");
    await expect(page.locator("#iletisim h2")).toHaveText("Sıradaki makineyi birlikte yapalım");
  });
});
