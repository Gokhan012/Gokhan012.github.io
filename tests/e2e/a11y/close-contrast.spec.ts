import { expect, test, type Page, type TestInfo } from "@playwright/test";

import { codeQuestions } from "../../../src/content/code-questions.ts";
import {
  advance,
  collectTargets,
  drawNothing,
  formatReport,
  goToStop,
  HIDE_CLOSE_FOREGROUND_CSS,
  measureSnapshot,
  openFrozenScene,
  settle,
  SOFTWARE,
  type MeasurementRow,
  type SceneWindow,
} from "./contrast-tools.ts";

const CLOSE_ROOTS = ["header", "#ust", "#inis", "#play", "#hint", ".tag", "#appx", "#anim", "#drive", "#gor", "#toast"];

/** Moves into or out of a close view without spending GPU time on intermediate frames. */
async function settleView(page: Page, unseenFrames = 10, unseenStep = 200) {
  await drawNothing(page, unseenFrames, unseenStep);
  await advance(page, SOFTWARE ? 2 : 6, 32);
  await settle(page);
}

async function closeCurrentView(page: Page) {
  await page.evaluate(() => {
    document.querySelector<HTMLElement>("#appx")?.click();
  });
  await settleView(page, 8, 220);
}

test.describe("contrast of text and controls in close views", () => {
  if (!SOFTWARE) test.setTimeout(120_000);

  // In parts, because every view takes long on a machine without a graphics card.
  const parts = ["phone and robot", "laptop and its questions", "speaker"] as const;
  const cases = parts.flatMap((part) =>
    (["day", "night"] as const).flatMap((mode) => (["tr", "en"] as const).map((lang) => ({ part, mode, lang }))),
  );
  for (const { part, mode, lang } of cases) {
    test(`close views: ${part} (${lang}, ${mode})`, async ({ page }, testInfo: TestInfo) => {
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

      const recordView = async (viewName: string, check?: (selectors: string[]) => void) => {
        const targets = await collectTargets(page, CLOSE_ROOTS);
        expect(targets.length, `Expected visible targets in ${viewName} (${mode}, ${lang})`).toBeGreaterThan(4);
        check?.(targets.map((t) => t.selector));

        const snap = await measureSnapshot(
          page,
          targets,
          { stop: viewName, mode, lang, project },
          { hideCss: HIDE_CLOSE_FOREGROUND_CSS },
        );
        allRows.push(...snap.rows);
        allUnmeasurable.push(...snap.unmeasurable);

        const viewFailures = snap.rows.filter((r) => r.ratio99 + 0.01 < r.limit);
        if (viewFailures.length > 0 || snap.unmeasurable.length > 0) {
          await testInfo.attach(`${project}-${mode}-${lang}-${viewName}.png`, {
            body: snap.withFgBuf,
            contentType: "image/png",
          });
        }
      };

      if (part === "phone and robot") {
        // 1. Phone with an open app (stop 1)
        await goToStop(page, 1);
        await page.evaluate(() => {
          document.querySelector<HTMLElement>("#apps button")?.click();
        });
        await settleView(page, 10, 200);
        await expect(page.locator("#appx")).toBeVisible();
        await recordView("phone-app", (sels) => {
          expect(sels.some((s) => s.includes("#appx"))).toBe(true);
        });
        await closeCurrentView(page);

        // 2. Driving the robot: idle panel + camera line #gor + spoken line #dsay (stop 2)
        await goToStop(page, 2);
        await expect(page.locator("#todrive")).toBeVisible();
        await page.evaluate(() => {
          document.querySelector<HTMLElement>("#todrive")?.click();
        });
        await settleView(page, 10, 200);
        await expect(page.locator("#drive")).toBeVisible();
        await expect(page.locator("#gor")).not.toHaveText("");
        await recordView("robot-drive", (sels) => {
          expect(sels.some((s) => s.includes("#drive"))).toBe(true);
          expect(sels.some((s) => s.includes("#fetch"))).toBe(true);
          expect(sels.some((s) => s.includes("#dsay"))).toBe(true);
          expect(sels.some((s) => s.includes("#gor"))).toBe(true);
        });

        // 3. Driving the robot while fetching (#fetch)
        await page.evaluate(() => {
          document.querySelector<HTMLElement>("#fetch")?.click();
        });
        await settleView(page, 6, 180);
        await expect(page.locator("#dsay")).not.toHaveText("");
        await recordView("robot-fetch", (sels) => {
          expect(sels.some((s) => s.includes("#dsay"))).toBe(true);
          expect(sels.some((s) => s.includes("#gor"))).toBe(true);
        });
        await closeCurrentView(page);

        // 4. Robot's face and animation bar (#tofaces)
        await page.evaluate(() => {
          document.querySelector<HTMLElement>("#tofaces")?.click();
        });
        await settleView(page, 10, 200);
        await expect(page.locator("#anim")).toBeVisible();
        await recordView("robot-face", (sels) => {
          expect(sels.some((s) => s.includes("#anim"))).toBe(true);
          expect(sels.some((s) => s.includes("#aprev"))).toBe(true);
          expect(sels.some((s) => s.includes("#anext"))).toBe(true);
        });
        await closeCurrentView(page);
      }

      if (part === "laptop and its questions") {
        // 5. Laptop details (large view of a project, stop 3)
        await goToStop(page, 3);
        await page.evaluate(() => {
          document.querySelector<HTMLElement>("#topc")?.click();
        });
        await settleView(page, 10, 200);
        await expect(page.locator("#appx")).toBeVisible();
        await recordView("laptop-details", (sels) => {
          expect(sels.some((s) => s.includes("#topc"))).toBe(true);
          expect(sels.some((s) => s.includes("#appx"))).toBe(true);
        });
        await closeCurrentView(page);

        // 6. Question demo on the laptop: every published question, while working and with the answer
        for (const qIndex of codeQuestions.keys()) {
          if (qIndex === 0) {
            await page.evaluate(() => {
              document.querySelector<HTMLElement>("#totry")?.click();
            });
          } else {
            await page.evaluate((idx) => {
              document.querySelectorAll<HTMLElement>("#ask button")[idx]?.click();
            }, qIndex);
          }
          // Working state (before answerAt >= 2900ms, after 420ms fade)
          await settleView(page, 6, 200);
          await expect(page.locator("#ask")).toBeVisible();
          await expect(page.locator("#asay")).not.toHaveText("");
          const workingText = (await page.locator("#asay").textContent()) ?? "";
          await recordView(`laptop-ask-${qIndex}-working`, (sels) => {
            expect(sels.some((s) => s.includes("#asay"))).toBe(true);
          });

          // Answer state (after questionDuration <= 5950ms)
          await settleView(page, 24, 280);
          await expect(page.locator("#asay")).not.toHaveText(workingText);
          await recordView(`laptop-ask-${qIndex}-answer`, (sels) => {
            expect(sels.some((s) => s.includes("#asay"))).toBe(true);
          });
        }
        await closeCurrentView(page);
      }

      if (part === "speaker") {
        // 7. Speaker view (__gl.aux(1))
        await goToStop(page, 3);
        await page.evaluate(() => {
          (window as unknown as SceneWindow).__gl?.aux(1);
        });
        await settleView(page, 10, 200);
        await expect(page.locator("#appx")).toBeVisible();
        await recordView("speaker", (sels) => {
          expect(sels.some((s) => s.includes("#appx"))).toBe(true);
        });
      }

      const failures = allRows.filter((r) => r.ratio99 + 0.01 < r.limit);
      const report = formatReport(allRows, failures);
      console.log(`\n=== CLOSE CONTRAST (${project} / ${lang} / ${mode}) ===\n${report}\n`);

      expect(allUnmeasurable, `Unmeasurable elements (${project} / ${lang} / ${mode})`).toEqual([]);
      expect(failures, `Contrast failures (${project} / ${lang} / ${mode}):\n${report}`).toEqual([]);
    });
  }
});
