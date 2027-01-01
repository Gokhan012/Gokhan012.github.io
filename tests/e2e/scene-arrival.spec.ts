import { expect, test, type Page } from "@playwright/test";

import { messages } from "../../src/content/site.ts";
import { compareImages, defaultLimits } from "../baseline/compare.ts";
import { decodePng } from "../baseline/png.ts";

const { tr } = messages;
const SLOW = { timeout: 90_000 };

/** Holds a file back until the returned function is called. */
async function hold(page: Page, file: string) {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((done) => {
    release = done;
  });
  await page.route(`**/scene/${file}`, async (route) => {
    await wait;
    await route.continue();
  });
  return release;
}

const scene = (page: Page) => page.locator("#gl");

test("what is asked for before the laptop has arrived happens when it is there", async ({ page }) => {
  test.setTimeout(180_000);
  const release = await hold(page, "robot.txt");
  await page.goto("/");
  await expect(scene(page)).toHaveClass(/rising/, SLOW);
  // The stop is chosen and its button pressed while there is no laptop yet.
  await page.locator("#duraklar a").nth(3).click();
  await expect(page.locator("#totry")).toBeVisible();
  await page.locator("#totry").click();
  await page.waitForTimeout(3000);
  await expect(page.locator("#ask")).toBeHidden();
  await expect(scene(page)).not.toHaveClass(/ready/);
  release();
  await expect(scene(page)).toHaveClass(/ready/, SLOW);
  await expect(page.locator("#ask")).toBeVisible(SLOW);
});

test("a demo opened from a project waits as long as the laptop needs", async ({ page }) => {
  test.setTimeout(180_000);
  const release = await hold(page, "hoparlor.txt");
  await page.goto("/");
  await expect(scene(page)).toHaveClass(/rising/, SLOW);
  await page.locator("#p-hoparlor").scrollIntoViewIfNeeded();
  await page.locator("#dinle").click();
  await page.waitForTimeout(11_000);
  release();
  await expect(page.locator("#appx")).toBeVisible(SLOW);
  await expect(page.locator("#duraklar a").nth(3)).toHaveAttribute("aria-current", "true");
});

test("a new choice takes back what was asked for", async ({ page }) => {
  test.setTimeout(180_000);
  const release = await hold(page, "robot.txt");
  await page.goto("/");
  await expect(scene(page)).toHaveClass(/rising/, SLOW);
  await page.locator("#duraklar a").nth(3).click();
  await page.locator("#totry").click();
  await page.locator("#duraklar a").nth(1).click();
  release();
  await expect(scene(page)).toHaveClass(/ready/, SLOW);
  await expect(page.locator("#telefon")).toBeVisible();
  await page.waitForTimeout(4500);
  await expect(page.locator("#ask")).toBeHidden();
  await expect(page.locator("#duraklar a").nth(1)).toHaveAttribute("aria-current", "true");
});

test("without the large models the page falls back to its texts", async ({ page }) => {
  await page.route("**/scene/robot.txt", (route) => route.abort());
  await page.goto("/");
  await expect(scene(page)).toHaveCount(0, SLOW);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("the scene comes back after the browser took the graphics card away", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(scene(page)).toHaveClass(/ready/, SLOW);
  const play = page.locator("#play");
  await play.click();
  await expect(play).toHaveAttribute("aria-label", tr.shell.stage.startAutoplay);
  const rested = async () => {
    // The lights of the board stop and the picture is refined.
    await page.waitForTimeout(7000);
    const image = decodePng(await scene(page).screenshot());
    return image;
  };
  const before = await rested();
  await page.evaluate(async () => {
    const context = document.querySelector<HTMLCanvasElement>("#gl")?.getContext("webgl2");
    const control = context?.getExtension("WEBGL_lose_context");
    control?.loseContext();
    await new Promise((done) => setTimeout(done, 300));
    control?.restoreContext();
  });
  await expect(scene(page)).not.toHaveClass(/ready/);
  await expect(scene(page)).toHaveClass(/ready/, SLOW);
  const after = await rested();
  expect(compareImages(before, after, defaultLimits.tolerance).different).toBeLessThan(defaultLimits.maxDifferent);
  await page.locator("#duraklar a").nth(2).click();
  await expect(page.locator("#duraklar a").nth(2)).toHaveAttribute("aria-current", "true", SLOW);
  expect(errors).toEqual([]);
});
