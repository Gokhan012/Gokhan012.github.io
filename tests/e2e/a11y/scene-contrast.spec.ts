import { expect, test } from "@playwright/test";

import {
  advance,
  collectTargets,
  formatReport,
  goToStop,
  measureSnapshot,
  openFrozenScene,
  settle,
  SOFTWARE,
  STOPS,
  type MeasurementRow,
} from "./contrast-tools.ts";

test.describe("contrast of text and controls over the 3D scene", () => {
  test.setTimeout(SOFTWARE ? 240_000 : 120_000);

  const cases = (["day", "night"] as const).flatMap((mode) => (["tr", "en"] as const).map((lang) => ({ mode, lang })));
  for (const { mode, lang } of cases) {
    test(`all 4 stops (${lang}, ${mode})`, async ({ page }, testInfo) => {
      const project = testInfo.project.name;
      await openFrozenScene(page, mode === "night");

      const allRows: MeasurementRow[] = [];
      const allUnmeasurable: string[] = [];

      if (lang === "en") {
        await page.evaluate(() => {
          document.querySelector<HTMLElement>("#lang")?.click();
        });
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await advance(page, 2);
        await settle(page);
      }

      for (const [stopIndex, stopName] of STOPS.entries()) {
        if (stopIndex > 0) await goToStop(page, stopIndex);

        // 1. Top of page (scrollY = 0): header without its own background + all stage overlays.
        const stageTargets = await collectTargets(page, ["header", "#ust", "#inis", "#play", "#hint", ".tag"]);
        expect(stageTargets.length, `Expected visible targets at ${stopName} (${mode}, ${lang})`).toBeGreaterThan(8);
        if (stopIndex === 0) {
          expect(
            stageTargets.some((t) => t.selector.includes("#hint")),
            `Expected #hint to be measured at board (${mode}, ${lang})`,
          ).toBe(true);
        } else {
          expect(
            stageTargets.some((t) => t.selector.includes(".tag")),
            `Expected .tag label to be measured at ${stopName} (${mode}, ${lang})`,
          ).toBe(true);
        }

        const mainSnap = await measureSnapshot(page, stageTargets, {
          stop: stopName,
          mode,
          lang,
          project,
        });
        allRows.push(...mainSnap.rows);
        allUnmeasurable.push(...mainSnap.unmeasurable);

        // 2. Scrolled slightly (scrollY = 20): header lies over canvas WITH its own background.
        await page.evaluate(() => window.scrollTo({ top: 20, behavior: "instant" }));
        await settle(page);
        await page.evaluate(() =>
          Promise.all(
            (document.querySelector("header")?.getAnimations() ?? []).map((a) => a.finished.catch(() => undefined)),
          ),
        );
        const headerTargets = await collectTargets(page, ["header"], "header[bg] ");
        expect(headerTargets.length).toBeGreaterThan(4);
        const vw = page.viewportSize()?.width ?? 1440;
        const headerSnap = await measureSnapshot(
          page,
          headerTargets,
          { stop: stopName, mode, lang, project },
          { clip: { x: 0, y: 0, width: vw, height: 60 } },
        );
        allRows.push(...headerSnap.rows);
        allUnmeasurable.push(...headerSnap.unmeasurable);

        // Return to top before moving to the next stop, which waits until the page has followed.
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      }

      const failures = allRows.filter((r) => r.ratio99 + 0.01 < r.limit);
      const report = formatReport(allRows, failures);
      console.log(`\n=== SCENE CONTRAST (${project} / ${lang} / ${mode}) ===\n${report}\n`);

      expect(allUnmeasurable, `Unmeasurable elements (${project} / ${lang} / ${mode})`).toEqual([]);
      expect(failures, `Contrast failures (${project} / ${lang} / ${mode}):\n${report}`).toEqual([]);
    });
  }
});
