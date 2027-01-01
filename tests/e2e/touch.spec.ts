import { expect, test, type Locator } from "@playwright/test";

import { messages } from "../../src/content/site";

const { tr, en } = messages;

// Real taps instead of mouse clicks. Runs in the projects with a touch screen, in Chromium and in WebKit.
/** The scene answers only when it stands still: tap until `result` is there. */
async function tapUntil(button: Locator, result: Locator) {
  await expect(async () => {
    if (!(await result.isVisible())) await button.tap({ timeout: 15_000 });
    await expect(result).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 120_000 });
}

test("a finger changes stops, language and night mode, opens an app and the quick view", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#gl")).toHaveClass(/ready/, { timeout: 60_000 });
  await page.locator("#play").tap();
  await expect(page.locator("#play")).toHaveAttribute("aria-label", tr.shell.stage.startAutoplay);

  const stops = page.locator("#duraklar a");
  for (const [i, id] of ["kart", "telefon", "robot", "pc"].entries()) {
    await stops.nth(i).tap();
    await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(stops.nth(i)).toHaveAttribute("aria-current", "true", { timeout: 30_000 });
  }

  await stops.nth(1).tap();
  await tapUntil(page.locator("#app-crewup"), page.locator("#appx"));
  await page.locator("#appx").tap();
  await expect(page.locator("#appx")).toBeHidden();

  await page.locator("#gece").tap();
  await expect(page.locator("html")).toHaveClass(/night/);
  await page.locator("#lang").tap();
  await expect(page.locator("#telefon h2")).toHaveText(en.shell.phone.title);

  await stops.nth(0).tap();
  await page.locator("#kart .ozetac").tap();
  await expect(page.locator("#ozet")).toHaveAttribute("open", "");
  await page.locator("#ozx").tap();
  await expect(page.locator("#ozet")).not.toHaveAttribute("open", "");
  await expect(page.locator("#kart .ozetac")).toBeFocused();
  expect(errors).toEqual([]);
});

test("a finger uses the filter and a demo and opens a project page", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator('#suz button[data-f="donanim"]').tap();
  await expect(page.locator("#p-fiksera")).toBeHidden();
  // The demo loads when it comes near.
  await page.locator("#p-kutu").scrollIntoViewIfNeeded();
  await page.locator("#kilitle").tap();
  await expect(page.locator("#kilitle")).toHaveText(tr.portfolio.demos.kutu.unlock);
  await page.locator("#p-kutu [data-page-link]").tap();
  await expect(page).toHaveURL(/\/projeler\/kutu\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
