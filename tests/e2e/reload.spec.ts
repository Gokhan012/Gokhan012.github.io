import { expect, test, type Page } from "@playwright/test";

import { messages } from "../../src/content/site.ts";
import type { Language } from "../../src/content/types.ts";
import type { Stop } from "../../src/scene/contract.ts";
import { toneOf } from "../../src/scene/tone.ts";

const STOP_IDS = ["kart", "telefon", "robot", "pc"] as const;
const STOPS: readonly Stop[] = [0, 1, 2, 3];
const SOFTWARE = process.env.SOFTWARE_GL === "1" || !!process.env.CI;

function expectedHeading(lang: Language, stop: Stop): string {
  const { shell } = messages[lang];
  if (stop === 0) return shell.title;
  if (stop === 1) return shell.phone.title;
  if (stop === 2) return shell.robot.title;
  return shell.laptop.title;
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });
  return errors;
}

async function readWireScaleX(page: Page): Promise<number> {
  return page.evaluate(() => {
    const wire = document.querySelector<HTMLElement>("#duraklar i");
    if (!wire) return Number.NaN;
    const raw = wire.style.transform;
    const match = /scaleX\(\s*([+-]?[\d.]+)\s*\)/.exec(raw);
    if (match) return Number(match[1]);
    const computed = getComputedStyle(wire).transform;
    const matrix = /^matrix\(\s*([+-]?[\d.]+),/.exec(computed);
    return matrix ? Number(matrix[1]) : 0;
  });
}

async function waitForSceneReady(page: Page) {
  await expect(page.locator("#gl")).toHaveClass(/ready/, { timeout: 60_000 });
}

async function pauseAutoplay(page: Page) {
  const play = page.locator("#play");
  const running = [messages.tr.shell.stage.stopAutoplay, messages.en.shell.stage.stopAutoplay];
  // A press before React has taken over the button is lost, and a second one could start the scene again. So wait for
  // React, whose properties are on the element from then on, and press once.
  await expect
    .poll(() => play.evaluate((button) => Object.keys(button).some((key) => key.startsWith("__reactProps"))), {
      timeout: 60_000,
    })
    .toBe(true);
  if (running.includes((await play.getAttribute("aria-label")) ?? "")) await play.click();
  await expect(play).toHaveAttribute(
    "aria-label",
    new RegExp(`^(${messages.tr.shell.stage.startAutoplay}|${messages.en.shell.stage.startAutoplay})$`),
  );
}

async function waitForStopAtRest(page: Page, stop: Stop) {
  await expect(page.locator(`#${STOP_IDS[stop]}`)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("#duraklar a").nth(stop)).toHaveAttribute("aria-current", "true", { timeout: 30_000 });
  await expect
    .poll(() => readWireScaleX(page), { timeout: SOFTWARE ? 90_000 : 30_000, intervals: [50, 100, 150] })
    .toBeCloseTo(stop / 3, 2);
}

async function assertTone(page: Page, stop: Stop, night: boolean) {
  const expected = toneOf({ from: stop, to: stop, progress: 1 }, night);
  await expect
    .poll(
      async () =>
        page.evaluate(() => ({
          bg: document.documentElement.style.getPropertyValue("--bg").replace(/\s+/g, ""),
          ink: document.documentElement.style.getPropertyValue("--ink").trim().toLowerCase(),
        })),
      { intervals: [50, 100, 150] },
    )
    .toEqual({
      bg: expected.background.replace(/\s+/g, ""),
      ink: expected.ink.toLowerCase(),
    });
}

async function assertSettingsAndBoardAfterReload(page: Page, lang: Language, night: boolean) {
  await waitForSceneReady(page);

  // 2. Language and night mode are kept.
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  await expect(page.locator("html")).toHaveClass(night ? /\bnight\b/ : /^(?!.*\bnight\b).*$/);
  await expect(page.locator("#gece")).toHaveAttribute("aria-pressed", night ? "true" : "false");
  await expect(page.locator("#kart h1")).toHaveText(messages[lang].shell.title);
  await expect(page.locator("#kart p")).toHaveText(messages[lang].shell.intro);

  // 3. Exactly one stop text is visible, and after reload it stands at the board (stop 0).
  await expect(page.locator("#ust > section:visible")).toHaveCount(1);
  await expect(page.locator("#kart")).toBeVisible();
  await expect(page.locator("#duraklar a").nth(0)).toHaveAttribute("aria-current", "true");
  for (const other of [1, 2, 3]) {
    await expect(page.locator("#duraklar a").nth(other)).not.toHaveAttribute("aria-current", "true");
  }

  // 5. --ink and --bg on html belong to board (stop 0) and the mode.
  await assertTone(page, 0, night);
}

async function chooseSettingsWithButtons(page: Page, lang: Language, night: boolean) {
  if (lang === "en") {
    await page.locator("#lang").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  }
  if (night) {
    await page.locator("#gece").click();
    await expect(page.locator("html")).toHaveClass(/\bnight\b/);
    await expect(page.locator("#gece")).toHaveAttribute("aria-pressed", "true");
  }
}

test.describe("reload at every stop", () => {
  test.setTimeout(SOFTWARE ? 360_000 : 120_000);

  for (const lang of ["tr", "en"] as const) {
    for (const night of [false, true]) {
      const mode = night ? "night" : "day";

      test(`all 4 stops keep state on reload (${lang}, ${mode})`, async ({ page }) => {
        const errors = trackErrors(page);

        await page.goto("/");
        await pauseAutoplay(page);
        await waitForSceneReady(page);
        await chooseSettingsWithButtons(page, lang, night);

        for (const stop of STOPS) {
          await pauseAutoplay(page);
          await page.locator("#duraklar a").nth(stop).click();
          await waitForStopAtRest(page, stop);
          await assertTone(page, stop, night);

          await page.reload();
          await pauseAutoplay(page);

          // 1-3, 5: ready, no errors, language/night kept, at board, tone matches board.
          await assertSettingsAndBoardAfterReload(page, lang, night);

          // 4-5: the same stop can be chosen again, arrives, and its tone matches.
          await page.locator("#duraklar a").nth(stop).click();
          await expect(page.locator(`#${STOP_IDS[stop]}`)).toBeVisible({ timeout: 30_000 });
          await expect(page.locator("#duraklar a").nth(stop)).toHaveAttribute("aria-current", "true", {
            timeout: 30_000,
          });
          await expect(page.locator("#ust > section:visible")).toHaveCount(1);
          await expect(page.locator(`#${STOP_IDS[stop]} :is(h1, h2)`)).toHaveText(expectedHeading(lang, stop));
          await assertTone(page, stop, night);
        }

        if (!night) {
          // Once per language: reload while a transition is running (from stop 3 -> 0).
          await page.locator("#duraklar a").nth(0).click();
          await expect
            .poll(() => readWireScaleX(page), { timeout: 20_000, intervals: [50, 100] })
            .toBeLessThan(0.95);
          const midScale = await readWireScaleX(page);
          expect(midScale).toBeGreaterThan(0.05);

          await page.reload();
          await pauseAutoplay(page);
          await assertSettingsAndBoardAfterReload(page, lang, false);

          // Once per language: reload scrolled to #projeler keeps scroll position within a few pixels.
          await page.evaluate(() => {
            const target = document.getElementById("projeler");
            if (target) window.scrollTo({ top: target.offsetTop, behavior: "instant" });
          });
          const beforeY = await page.evaluate(() => window.scrollY);
          expect(beforeY).toBeGreaterThan(200);

          await page.reload();
          await waitForSceneReady(page);
          await expect(page.locator("html")).toHaveAttribute("lang", lang);
          await expect(page.locator("#projeler")).toBeVisible();

          const afterY = await page.evaluate(() => window.scrollY);
          expect(Math.abs(afterY - beforeY)).toBeLessThanOrEqual(10);
        }

        expect(errors).toEqual([]);
      });
    }
  }
});
