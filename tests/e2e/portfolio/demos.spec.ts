import { expect, test } from "@playwright/test";

test.describe("portfolio demos", () => {
  test("TanıKode steps, robot face demo, and speaker photo render", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const tanikode = page.locator("#p-tanikode");
    await tanikode.scrollIntoViewIfNeeded();
    await expect(tanikode.locator("ol li")).toHaveCount(4);

    const robot = page.locator("#p-robot");
    await robot.scrollIntoViewIfNeeded();
    await expect(page.locator("#face")).toBeVisible();
    for (const id of ["#b-kutu", "#b-elma", "#b-bardak", "#b-dans"]) {
      await expect(page.locator(id)).toBeEnabled();
    }
    await page.locator("#b-elma").click();
    await expect(page.locator("#b-elma")).toHaveAttribute("aria-pressed", "true");
    await page.locator("#b-dans").click();
    await expect(page.locator("#b-elma")).toHaveAttribute("aria-pressed", "false");

    const speakerImg = page.locator("#p-hoparlor img");
    await speakerImg.scrollIntoViewIfNeeded();
    await expect(speakerImg).toHaveAttribute("src", "/images/hoparlor.jpg");
  });

  test("CrewUp expenses recalculate exact transfers via keyboard", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#p-crewup").scrollIntoViewIfNeeded();

    const debts = page.locator("#borc");
    const transfers = debts.locator("[aria-label]");
    await expect(debts).toContainText("Kişi başı 480 TL");
    await expect(transfers).toHaveCount(1);
    await expect(transfers.first()).toHaveAttribute("aria-label", "Mert, Gökhan: 120 TL");

    // Change Benzin (row 1) payer from Mert to Gökhan using keyboard
    const row1Gokhan = page.locator("#masraf > div").nth(1).getByRole("button", { name: "Gökhan" });
    await row1Gokhan.focus();
    await page.keyboard.press("Enter");
    await expect(row1Gokhan).toHaveAttribute("aria-pressed", "true");
    await expect(transfers).toHaveCount(1);
    await expect(transfers.first()).toHaveAttribute("aria-label", "Mert, Gökhan: 480 TL");

    // Now Ece has paid 480, Gökhan 360 and Mert 600; the share is 480 each
    const row2Mert = page.locator("#masraf > div").nth(2).getByRole("button", { name: "Mert" });
    await row2Mert.click();
    await expect(transfers).toHaveCount(1);
    await expect(transfers.first()).toHaveAttribute("aria-label", "Gökhan, Mert: 120 TL");
  });

  test("Fiksera votes reorder ideas via keyboard", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#p-fiksera").scrollIntoViewIfNeeded();

    const list = page.locator("#fikir li");
    await expect(list.first()).toContainText("Mahalle takas dolabı");

    const secondBtn = list.nth(1).locator("button");
    await secondBtn.focus();
    await page.keyboard.press("Space");

    await expect(list.first()).toContainText("Sessiz çalışma haritası");
    await expect(list.first().locator("button")).toHaveAttribute("aria-pressed", "true");
    await expect(list.first().locator("b")).toHaveText("129");
  });

  test("Kutu lock and LCD message work", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#p-kutu").scrollIntoViewIfNeeded();

    await expect(page.locator("#lcd1")).toHaveText("KUTU AÇIK");
    await expect(page.locator("#lcd2")).toHaveText("Merhaba");

    await page.locator("#lcdin").fill("Selam kutu");
    await expect(page.locator("#lcd2")).toHaveText("Selam kutu");

    await page.locator("#kilitle").click();
    await expect(page.locator("#lcd1")).toHaveText("KUTU KİLİTLİ");
    await expect(page.locator("#kilitle")).toHaveText("Kilidi aç");
  });

  test("SmartCapture selection moves and resizes with keyboard and captures", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#p-smart").scrollIntoViewIfNeeded();

    const frame = page.locator("#sec");
    await expect(frame).toBeVisible();
    const initialLeft = await frame.evaluate((el) => el.style.left);
    const initialWidth = await frame.evaluate((el) => el.style.width);

    await frame.focus();
    await page.keyboard.press("ArrowLeft");
    const movedLeft = await frame.evaluate((el) => el.style.left);
    expect(movedLeft).not.toBe(initialLeft);

    await page.keyboard.press("Shift+ArrowRight");
    const resizedWidth = await frame.evaluate((el) => el.style.width);
    expect(resizedWidth).not.toBe(initialWidth);

    // Wait for image to load before capturing
    await page.locator("#ekran img").evaluate((img: HTMLImageElement) => {
      if (img.complete && img.naturalWidth > 0) return;
      return new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
      });
    });

    await page.locator("#yakala").click();
    await expect(page.locator("#kesit")).toBeVisible();
    await expect(page.locator("#kbilgi")).toContainText("piksel yakalandı");
  });

  test("Turnike blink transitions from watching to result with normal motion", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#p-turnike").scrollIntoViewIfNeeded();

    await page.locator("#tcanli").click();
    await expect(page.locator("#tdur")).toHaveText("Gözlere bakıyor");
    await expect(page.locator("#tdur")).toHaveText("Göz kırptı: canlı, geçebilir", {
      timeout: 5000,
    });
    await expect(page.locator("#turnike")).toHaveAttribute("data-s", "ok");
  });

  test("Turnike blink and photo checks work with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#p-turnike").scrollIntoViewIfNeeded();

    await page.locator("#tcanli").click();
    await expect(page.locator("#tdur")).toHaveText("Göz kırptı: canlı, geçebilir");
    await expect(page.locator("#turnike")).toHaveAttribute("data-s", "ok");

    await page.locator("#tfoto").click();
    await expect(page.locator("#tdur")).toHaveText("Hiç kırpmadı: fotoğraf, geçemez");
    await expect(page.locator("#turnike")).toHaveAttribute("data-s", "no");
  });
});
