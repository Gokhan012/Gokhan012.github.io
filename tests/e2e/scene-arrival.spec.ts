import { expect, test, type Page } from "@playwright/test";

import { compareImages, defaultLimits } from "../baseline/compare.ts";
import { decodePng } from "../baseline/png.ts";
import { finishOpening, goToStop, openFrozenScene, type SceneWindow } from "./a11y/contrast-tools.ts";

const SLOW = { timeout: 90_000 };

// Without a graphics card a large picture takes a second. These tests are about when things happen, not about the size.
test.beforeEach(async ({ page }) => {
  const software = process.env.SOFTWARE_GL === "1" || !!process.env.CI;
  if (software && (page.viewportSize()?.width ?? 0) > 1000) await page.setViewportSize({ width: 960, height: 540 });
});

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

/** Takes the graphics card away from the page and gives it back, as phones do with pages in the background. */
async function takeGraphicsCard(page: Page) {
  // In two steps: the browser refuses to give it back while it is still telling the page about the loss.
  for (const [event, method] of [
    ["webglcontextlost", "loseContext"],
    ["webglcontextrestored", "restoreContext"],
  ] as const) {
    await page.evaluate(
      async ([event, method]) => {
        const canvas = document.querySelector<HTMLCanvasElement>("#gl");
        const told = new Promise((done) => canvas?.addEventListener(event, done, { once: true }));
        const store = window as unknown as { card?: WEBGL_lose_context | null };
        // A lost context does not hand out its extensions any more.
        store.card ??= canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context");
        store.card?.[method]();
        await told;
      },
      [event, method] as const,
    );
  }
}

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

test("leaving the first screen takes back what was asked for", async ({ page }) => {
  test.setTimeout(180_000);
  const release = await hold(page, "robot.txt");
  await page.goto("/");
  await expect(scene(page)).toHaveClass(/rising/, SLOW);
  await page.locator("#duraklar a").nth(3).click();
  await page.locator("#totry").click();
  await page.locator("#iletisim").scrollIntoViewIfNeeded();
  release();
  await expect(scene(page)).toHaveClass(/ready/, SLOW);
  await page.waitForTimeout(4500);
  await page.evaluate(() => {
    scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(1000);
  await expect(page.locator("#ask")).toBeHidden();
  // Asked again, it works.
  await page.locator("#totry").click();
  await expect(page.locator("#ask")).toBeVisible(SLOW);
});

test("without the large models the page falls back to its texts", async ({ page }) => {
  await page.route("**/scene/robot.txt", (route) => route.abort());
  await page.goto("/");
  await expect(scene(page)).toHaveCount(0, SLOW);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("the scene also comes when the graphics card is taken away while it is built", async ({ page, context }) => {
  await openFrozenScene(page, false);
  const undisturbed = decodePng(await scene(page).screenshot());
  const size = page.viewportSize();
  await page.close();

  const second = await context.newPage();
  if (size) await second.setViewportSize(size);
  const errors: string[] = [];
  second.on("pageerror", (error) => errors.push(error.message));
  await second.addInitScript(() => {
    // Takes it away at the first shader, long before the scene is ready. The page's own clock stands still later.
    const later = setTimeout.bind(window);
    const original = WebGL2RenderingContext.prototype.linkProgram;
    let done = false;
    WebGL2RenderingContext.prototype.linkProgram = function (program) {
      original.call(this, program);
      if (done) return;
      done = true;
      const control = this.getExtension("WEBGL_lose_context");
      control?.loseContext();
      later(() => control?.restoreContext(), 50);
      document.documentElement.dataset["lost"] = "yes";
    };
  });
  await openFrozenScene(second, false);
  await expect(second.locator("html")).toHaveAttribute("data-lost", "yes");
  const after = decodePng(await scene(second).screenshot());
  expect(compareImages(undisturbed, after, defaultLimits.tolerance).different).toBeLessThan(defaultLimits.maxDifferent);
  expect(errors).toEqual([]);
});

test("the scene comes back after the browser took the graphics card away", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openFrozenScene(page, false);
  const before = decodePng(await scene(page).screenshot());
  await page.evaluate(() => {
    delete (window as unknown as Partial<SceneWindow>).__gl; // the new scene puts its own there
  });
  await takeGraphicsCard(page);
  await finishOpening(page);
  const after = decodePng(await scene(page).screenshot());
  expect(compareImages(before, after, defaultLimits.tolerance).different).toBeLessThan(defaultLimits.maxDifferent);
  await goToStop(page, 2);
  await expect(page.locator("#duraklar a").nth(2)).toHaveAttribute("aria-current", "true");
  expect(errors).toEqual([]);
});

test("the laptop and its text show the same project after the graphics card was taken away", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await expect(scene(page)).toHaveClass(/ready/, SLOW);
  await page.locator("#duraklar a").nth(3).click();
  const project = page.locator("#work p");
  const first = (await project.textContent()) ?? "";
  await expect(async () => {
    await page.locator("#wnext").click();
    await expect(project).not.toHaveText(first, { timeout: 1000 });
  }).toPass(SLOW);
  await takeGraphicsCard(page);
  // The new laptop starts with its first slide.
  await expect(project).toHaveText(first, SLOW);
  await expect(scene(page)).toHaveClass(/ready/, SLOW);
});
