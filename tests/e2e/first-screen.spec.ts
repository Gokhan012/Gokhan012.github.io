import { expect, test, type Page } from "@playwright/test";

import { messages, phoneApps, projects } from "../../src/content/published.ts";

const { tr, en } = messages;
const visibleIds = new Set(projects.map((p) => p.id));

/** Opens the page and waits until the 3D scene answers. */
async function openScene(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator("#gl")).toHaveClass(/ready/, { timeout: 60_000 });
}

/** Opens the page at a stop and keeps it there: on a slow machine autoplay would go on before the test does. */
async function openStop(page: Page, stop: number) {
  await openScene(page);
  await page.locator("#play").click();
  await page.locator("#duraklar a").nth(stop).click();
}

/** The scene answers only when it stands still, which takes long without a graphics card: press until `result` is there. */
async function pressUntil(page: Page, button: string, result: string) {
  await expect(async () => {
    if (!(await page.locator(result).isVisible())) await page.locator(button).click({ timeout: 15_000 });
    await expect(page.locator(result)).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 120_000 });
}

const noErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
};

test.describe("first screen", () => {
  test.setTimeout(240_000);

  test("every stop shows its own text and is marked in the header", async ({ page }) => {
    const errors = noErrors(page);
    await openScene(page);
    const stops = page.locator("#duraklar a");
    for (const [i, id] of ["kart", "telefon", "robot", "pc"].entries()) {
      await stops.nth(i).click();
      await expect(page.locator(`#${id}`)).toBeVisible();
      // Machines without a graphics card need long for a transition.
      await expect(stops.nth(i)).toHaveAttribute("aria-current", "true", { timeout: 30_000 });
      await expect(page.locator("#ust > section:visible")).toHaveCount(1);
    }
    expect(errors).toEqual([]);
  });

  test("an app opens on the phone, is read out and closes with Escape", async ({ page }) => {
    const appEntries = Object.entries(phoneApps);
    const chosen = appEntries.find(([id]) => id === "crewup") ?? appEntries[0];
    expect(chosen).toBeDefined();
    if (!chosen) return;
    const [appId, app] = chosen;
    await openStop(page, 1);
    await pressUntil(page, `#app-${appId}`, "#appx");
    await expect(page.locator("#appsay")).toContainText(app.name.tr);
    await expect(page.locator("#play")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(page.locator("#appx")).toBeHidden();
    await expect(page.locator("#play")).toBeVisible();
  });

  for (const { button, stop, result } of [
    { button: "#app-crewup", stop: 1, result: '[data-view="phone"]' },
    { button: "#todrive", stop: 2, result: '[data-view="drive"]' },
  ]) {
    test(`${button} pressed while the scene still hurries to another stop opens its view once`, async ({ page }) => {
      await openScene(page);
      await page.locator("#play").click();
      await page.evaluate(
        async ({ button, stop, result }) => {
          const seen = window as unknown as { __changes: boolean[] };
          seen.__changes = [];
          new MutationObserver(() => {
            const open = document.querySelector(result) !== null;
            if (open !== (seen.__changes.at(-1) ?? false)) seen.__changes.push(open);
          }).observe(document.body, { attributes: true, childList: true, subtree: true });
          const frame = () => new Promise(requestAnimationFrame);
          const choose = (n: number) => document.querySelectorAll<HTMLElement>("#duraklar a")[n]?.click();
          choose(3);
          for (let i = 0; i < 3; i++) await frame();
          choose(stop);
          await frame();
          document.querySelector<HTMLElement>(button)?.click();
        },
        { button, stop, result },
      );
      await expect(page.locator(result).first()).toBeVisible({ timeout: 60_000 });
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => (window as unknown as { __changes: boolean[] }).__changes)).toEqual([true]);
    });
  }

  test("the robot stops when its panel closes while a key is held", async ({ page }) => {
    await openStop(page, 2);
    await pressUntil(page, "#todrive", "#drive");
    const forward = page.locator("#drive button").first();
    await page.keyboard.down("ArrowUp");
    await expect(forward).toHaveClass(/pressed/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#drive")).toBeHidden();
    await page.keyboard.up("ArrowUp");
    await pressUntil(page, "#todrive", "#drive");
    await expect(forward).not.toHaveClass(/pressed/);
  });

  test("the laptop answers a sample question in both languages", async ({ page }) => {
    await openStop(page, 3);
    // The first text stands for three seconds only, which a slow machine can miss; so the page writes down what it said.
    await page.evaluate(() => {
      const said: string[] = [];
      Object.assign(window, { said });
      new MutationObserver(() => {
        said.push(document.getElementById("asay")?.textContent ?? "");
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await pressUntil(page, "#totry", "#ask");
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { said: string[] }).said))
      .toContain(tr.shell.laptop.gathering);
    await expect(page.locator("#asay")).not.toHaveText(tr.shell.laptop.gathering, { timeout: 40_000 });
    await expect(page.locator("#asay")).not.toBeEmpty();
    await page.locator("#lang").click();
    await expect(page.locator("#pc")).toContainText(en.shell.laptop.sampleNote);
  });

  test("the pause button stops autoplay", async ({ page }) => {
    await openScene(page);
    const play = page.locator("#play");
    await expect(play).toHaveAttribute("aria-label", tr.shell.stage.stopAutoplay);
    await play.click();
    await expect(play).toHaveAttribute("aria-label", tr.shell.stage.startAutoplay);
  });

  test("the box demo and the board share one lock", async ({ page }) => {
    await openScene(page);
    if (!visibleIds.has("kutu")) {
      await expect(page.locator("#p-kutu")).toHaveCount(0);
      return;
    }
    await page.locator("#p-kutu").scrollIntoViewIfNeeded();
    await page.locator("#kilitle").click();
    await expect(page.locator("#kilitle")).toHaveText(tr.portfolio.demos.kutu.unlock);
    await page.locator("#kilitle").click();
    await expect(page.locator("#kilitle")).toHaveText(tr.portfolio.demos.kutu.lock);
  });

  test("a reload in the middle keeps English and night mode, and the way back up works", async ({ page }) => {
    const errors = noErrors(page);
    await page.addInitScript(() => {
      localStorage.setItem("dil", "en");
      localStorage.setItem("gece", "1");
    });
    await openScene(page);
    await page.locator("#deneyim").scrollIntoViewIfNeeded();
    await page.reload();
    await expect(page.locator("#gl")).toHaveClass(/ready/, { timeout: 60_000 });
    await expect(page.locator("html")).toHaveClass(/night/);
    await expect(page.locator("#robot h2")).toHaveText(en.shell.robot.title);
    await page.evaluate(() => {
      scrollTo(0, 0);
    });
    await page.locator("#duraklar a").nth(2).click();
    await expect(page.locator("#robot")).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test("a used demo keeps its state when the language changes", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator("#p-crewup").scrollIntoViewIfNeeded();
  const firstRow = page.locator("#masraf > div").first();
  const second = firstRow.getByRole("button").nth(1);
  const third = firstRow.getByRole("button").nth(2);
  const other = (await second.getAttribute("aria-pressed")) === "true" ? third : second;
  await other.click();
  await expect(other).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#borc")).toContainText(tr.portfolio.demos.crewup.perPerson);

  await page.locator("#lang").click();
  await expect(page.locator("#borc")).toContainText(en.portfolio.demos.crewup.perPerson);
  await expect(other).toHaveAttribute("aria-pressed", "true");
});

test("without WebGL the introduction, the sections and the face demo still work", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.includes("webgl") ? null : (original as (...all: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("#gl")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#duraklar")).toBeHidden();
  await expect(page.getByRole("navigation", { name: tr.shell.header.sectionsLabel })).toBeVisible();
  await expect(page.locator("#ldene")).toHaveCount(0);
  // For some 20 ms after a long jump WebKit finds only the empty page under a click; no finger is that fast.
  await page.locator("#b-kutu").scrollIntoViewIfNeeded();
  await page.locator("#b-kutu").hover();
  await expect.poll(() => page.locator("#b-kutu").evaluate((button) => button.matches(":hover"))).toBe(true);
  await page.locator("#b-kutu").click();
  await expect(page.locator("#b-kutu")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#p-kutu").scrollIntoViewIfNeeded();
  await page.locator("#kilitle").click();
  await expect(page.locator("#kilitle")).toHaveText(tr.portfolio.demos.kutu.unlock);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing starts by itself", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#play")).toHaveAttribute("aria-label", tr.shell.stage.startAutoplay);
  });
});
