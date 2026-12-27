import { expect, test } from "@playwright/test";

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

  test("updates contact mailto link and copies email address", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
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
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("prerendered HTML contains all sections and project texts", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#hak h2")).toHaveText("Hakkımda");
    await expect(page.locator("#p-tanikode h3")).toHaveText("TanıKode");
    await expect(page.locator("#p-crewup h3")).toHaveText("CrewUp");
    await expect(page.locator("#yetenek h2")).toHaveText("Yetenekler");
    await expect(page.locator("#deneyim h2")).toHaveText("Eğitim ve deneyim");
    await expect(page.locator("#iletisim h2")).toHaveText("Sıradaki makineyi birlikte yapalım");
  });
});
