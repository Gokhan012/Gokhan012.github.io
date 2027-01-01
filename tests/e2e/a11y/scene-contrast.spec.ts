import { expect, test, type Page } from "@playwright/test";

import { freeze, type Frozen } from "../../baseline/freeze.ts";
import { decodePng } from "../../baseline/png.ts";
import { parseCssColor, requiredContrast, type Rgba } from "../../unit/a11y/contrast.ts";
import { formatRgb, measureElementContrast, type CssRect } from "../../unit/a11y/pixels.ts";

interface SceneWindow {
  __test: Frozen;
  __gl?: {
    fine(): number;
    busy(): boolean;
  };
}

const DATE = Date.parse("2026-01-15T10:24:00+03:00");
const STOPS = ["board", "phone", "robot", "laptop"] as const;
const STOP_IDS = ["kart", "telefon", "robot", "pc"] as const;
const STEP = 3200 / (13 * 15);
const SOFTWARE = process.env.SOFTWARE_GL === "1" || !!process.env.CI;
const TARGET_REFINED = SOFTWARE ? 4 : 16;

const HIDE_FOREGROUND_CSS = `
header, header *,
#ust, #ust *,
#inis, #inis *,
#play, #play *,
#hint, #hint *,
.tag, .tag * {
  color: transparent !important;
  -webkit-text-fill-color: transparent !important;
  border-color: transparent !important;
}
header svg *,
#ust svg *,
#inis svg *,
#play svg *,
#hint svg * {
  stroke: transparent !important;
  fill: transparent !important;
}
`;

interface TargetSample {
  kind: "text" | "icon" | "border";
  selector: string;
  text: string;
  color: string;
  opacity: number;
  fontSize: number;
  fontWeight: number;
  rects: CssRect[];
  excludeRects?: CssRect[];
}

interface MeasurementRow {
  stop: string;
  mode: "day" | "night";
  lang: "tr" | "en";
  project: string;
  kind: "text" | "icon" | "border";
  element: string;
  text: string;
  ratio99: number;
  median: number;
  limit: number;
  worstBg: string;
}

async function advance(page: Page, frames: number, step = STEP) {
  await page.evaluate(
    ([n, dt]) => (window as unknown as SceneWindow).__test.advance(n, dt),
    [frames, step] as const,
  );
}

async function settle(page: Page) {
  await page.evaluate(async () => {
    for (const a of document.getAnimations()) {
      if (a.effect?.getComputedTiming().iterations !== Infinity) {
        try {
          a.finish();
        } catch {
          // Ignore animations that cannot be finished synchronously.
        }
      }
    }
    await (window as unknown as SceneWindow).__test.settle();
  });
}

async function waitForRest(page: Page) {
  for (let i = 0; i < 45; i++) {
    await advance(page, 15);
    await settle(page);
    const done = await page.evaluate((target) => {
      const gl = (window as unknown as SceneWindow).__gl;
      return !gl?.busy() && (gl?.fine() ?? 0) >= target;
    }, TARGET_REFINED);
    if (done) return;
  }
  throw new Error("The 3D scene did not come to rest");
}

async function openFrozenScene(page: Page, night: boolean) {
  await page.addInitScript(freeze, DATE);
  await page.addInitScript((isNight: boolean) => {
    if (isNight) localStorage.setItem("gece", "1");
    else localStorage.removeItem("gece");
    localStorage.removeItem("dil");
  }, night);

  await page.goto("/", { waitUntil: "networkidle" });
  await expect
    .poll(() => page.evaluate(() => (window as unknown as SceneWindow).__gl !== undefined), { timeout: 60_000 })
    .toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await advance(page, 1);
  await page.waitForLoadState("networkidle");
  // Finish the 4-frame compile delay + 2.4s opening animation so #gl has class "ready" and opacity 1.
  await advance(page, 4, 16);
  await advance(page, 10, 300);
  await settle(page);
  await expect(page.locator("#gl")).toHaveClass(/ready/);
  // Stop autoplay so the scene stays on the chosen stop.
  await page.evaluate(() => {
    document.querySelector<HTMLElement>("#play")?.click();
  });
  await waitForRest(page);
}

async function goToStop(page: Page, stop: number) {
  await page.evaluate((n) => {
    document.querySelectorAll<HTMLElement>("#duraklar a")[n]?.click();
  }, stop);
  await advance(page, 10, 400);
  await waitForRest(page);
  await expect(page.locator(`#${STOP_IDS[stop]}`)).toBeVisible();
}

async function collectTargets(page: Page, roots: readonly string[], labelPrefix = ""): Promise<TargetSample[]> {
  return page.evaluate(
    ({ rootSelectors, prefix }) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const samples: TargetSample[] = [];

      const effectiveVisibility = (el: Element): number => {
        if (el.closest(".sr-only, [hidden], [aria-hidden='true'], :disabled, [aria-disabled='true']")) return 0;
        let opacity = 1;
        let cur: Element | null = el;
        while (cur && cur !== document.documentElement) {
          const st = getComputedStyle(cur);
          if (st.display === "none" || st.visibility === "hidden") return 0;
          opacity *= parseFloat(st.opacity || "1");
          if (opacity <= 0.01) return 0;
          cur = cur.parentElement;
        }
        return opacity;
      };

      const describe = (el: Element): string => {
        const tag = el.tagName.toLowerCase();
        if (el.id) return `${prefix}${tag}#${el.id}`;
        const parentWithId = el.parentElement?.closest("[id]");
        const parentPart = parentWithId ? `#${parentWithId.id} ` : "";
        const href = el.getAttribute("href");
        if (tag === "a" && href) return `${prefix}${parentPart}a[href="${href}"]`;
        if (el.closest(".tag")) {
          const tagParent = el.closest(".tag");
          const idx = tagParent ? [...document.querySelectorAll(".tag")].indexOf(tagParent) : 0;
          return `${prefix}.tag[${idx}] ${tag}`;
        }
        if (el.closest("header")) return `${prefix}header ${tag}`;
        return `${prefix}${parentPart}${tag}`;
      };

      const clipRect = (r: DOMRect): CssRect | null => {
        const x0 = Math.max(0, r.left);
        const y0 = Math.max(0, r.top);
        const x1 = Math.min(vw, r.right);
        const y1 = Math.min(vh, r.bottom);
        if (x1 - x0 < 1 || y1 - y0 < 1) return null;
        return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
      };

      const seenTextEls = new Set<Element>();
      const seenSvgs = new Set<Element>();
      const seenButtons = new Set<Element>();

      for (const rootSel of rootSelectors) {
        const rootNodes = [...document.querySelectorAll(rootSel)];
        for (const root of rootNodes) {
          // 1. Text elements (own text nodes, one box per line from Range.getClientRects)
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          const textNodesByEl = new Map<Element, Text[]>();
          let node: Node | null;
          while ((node = walker.nextNode())) {
            const raw = (node.textContent ?? "").replace(/\s+/g, " ").trim();
            if (!raw) continue;
            const el = node.parentElement;
            if (!el) continue;
            const list = textNodesByEl.get(el) ?? [];
            list.push(node as Text);
            textNodesByEl.set(el, list);
          }

          for (const [el, textNodes] of textNodesByEl) {
            if (seenTextEls.has(el)) continue;
            seenTextEls.add(el);
            const opacity = effectiveVisibility(el);
            if (opacity <= 0) continue;

            const rects: CssRect[] = [];
            const parts: string[] = [];
            for (const tn of textNodes) {
              const t = (tn.textContent ?? "").replace(/\s+/g, " ").trim();
              if (t) parts.push(t);
              const range = document.createRange();
              range.selectNodeContents(tn);
              for (const r of [...range.getClientRects()]) {
                const clipped = clipRect(r);
                if (clipped) rects.push(clipped);
              }
            }
            if (rects.length === 0) continue;

            const st = getComputedStyle(el);
            const fontSize = parseFloat(st.fontSize || "16");
            const fontWeight = parseInt(st.fontWeight || "400", 10) || 400;

            samples.push({
              kind: "text",
              selector: describe(el),
              text: parts.join(" ").slice(0, 40),
              color: st.color,
              opacity,
              fontSize,
              fontWeight,
              rects,
            });
          }

          // 2. Icons (SVGs inside controls/labels, excluding #lines)
          const svgs = root.matches("svg") ? [root] : [...root.querySelectorAll("svg")];
          for (const svg of svgs) {
            if (svg.id === "lines" || seenSvgs.has(svg)) continue;
            seenSvgs.add(svg);
            // SVGs often carry aria-hidden="true" while their button is visible, so check parent visibility.
            const host = svg.parentElement ?? svg;
            const opacity = effectiveVisibility(host);
            if (opacity <= 0) continue;
            const st = getComputedStyle(svg);
            if (st.display === "none" || st.visibility === "hidden") continue;
            const svgOpacity = opacity * parseFloat(st.opacity || "1");
            if (svgOpacity <= 0.01) continue;

            const rect = clipRect(svg.getBoundingClientRect());
            if (!rect) continue;

            const label = host.getAttribute("aria-label") ?? host.textContent?.trim().slice(0, 30) ?? "";
            samples.push({
              kind: "icon",
              selector: `${describe(host)} svg`,
              text: label,
              color: st.color,
              opacity: svgOpacity,
              fontSize: 0,
              fontWeight: 400,
              rects: [rect],
            });
          }

          // 3. Button borders (WCAG 1.4.11)
          const buttons = root.matches("button") ? [root] : [...root.querySelectorAll("button")];
          for (const btn of buttons) {
            if (seenButtons.has(btn)) continue;
            seenButtons.add(btn);
            const opacity = effectiveVisibility(btn);
            if (opacity <= 0) continue;
            const st = getComputedStyle(btn);
            const bw = parseFloat(st.borderTopWidth || "0");
            if (bw <= 0 || st.borderTopStyle === "none") continue;
            if (st.borderTopColor === "rgba(0, 0, 0, 0)" || st.borderTopColor === "transparent") continue;

            const rect = clipRect(btn.getBoundingClientRect());
            if (!rect) continue;

            // Exclude inner text and SVG icons so only the border pixels are measured.
            const excludeRects: CssRect[] = [];
            const bwWalker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
            let tn: Node | null;
            while ((tn = bwWalker.nextNode())) {
              if (!(tn.textContent ?? "").trim()) continue;
              const range = document.createRange();
              range.selectNodeContents(tn);
              for (const r of [...range.getClientRects()]) {
                const clipped = clipRect(r);
                if (clipped) excludeRects.push(clipped);
              }
            }
            for (const svg of [...btn.querySelectorAll("svg")]) {
              const r = clipRect(svg.getBoundingClientRect());
              if (r) excludeRects.push(r);
            }

            const label = btn.getAttribute("aria-label") ?? btn.textContent?.replace(/\s+/g, " ").trim().slice(0, 30) ?? "";
            samples.push({
              kind: "border",
              selector: `${describe(btn)} [border]`,
              text: label,
              color: st.borderTopColor,
              opacity,
              fontSize: 0,
              fontWeight: 400,
              rects: [rect],
              excludeRects,
            });
          }
        }
      }

      return samples;
    },
    { rootSelectors: roots, prefix: labelPrefix },
  );
}

async function measureSnapshot(
  page: Page,
  targets: readonly TargetSample[],
  meta: { stop: string; mode: "day" | "night"; lang: "tr" | "en"; project: string },
  clip?: { x: number; y: number; width: number; height: number },
): Promise<{ rows: MeasurementRow[]; unmeasurable: string[] }> {
  await settle(page);
  const withFgBuf = await page.screenshot({ animations: "disabled", ...(clip ? { clip } : {}) });
  const withoutFgBuf = await page.screenshot({
    animations: "disabled",
    style: HIDE_FOREGROUND_CSS,
    ...(clip ? { clip } : {}),
  });

  const withFg = decodePng(withFgBuf);
  const withoutFg = decodePng(withoutFgBuf);
  const viewportWidth = clip ? clip.width : (page.viewportSize()?.width ?? withFg.width);
  const scale = withFg.width / viewportWidth;

  const rows: MeasurementRow[] = [];
  const unmeasurable: string[] = [];

  for (const target of targets) {
    const parsed = parseCssColor(target.color);
    if (!parsed) {
      unmeasurable.push(
        `${meta.project} ${meta.mode} ${meta.lang} ${meta.stop} ${target.selector}: unreadable color "${target.color}"`,
      );
      continue;
    }
    const fg: Rgba = { ...parsed, a: parsed.a * target.opacity };
    const adjustedRects = clip
      ? target.rects.map((r) => ({ ...r, x: r.x - clip.x, y: r.y - clip.y }))
      : target.rects;
    const adjustedExclude = clip
      ? target.excludeRects?.map((r) => ({ ...r, x: r.x - clip.x, y: r.y - clip.y }))
      : target.excludeRects;

    const result = measureElementContrast(withFg, withoutFg, adjustedRects, fg, {
      scale,
      padCss: 2,
      ...(adjustedExclude ? { excludeRects: adjustedExclude } : {}),
    });

    if (!result) {
      unmeasurable.push(
        `${meta.project} ${meta.mode} ${meta.lang} ${meta.stop} ${target.selector} ("${target.text}"): 0 differing pixels`,
      );
      continue;
    }

    const limit = target.kind === "text" ? requiredContrast(target.fontSize, target.fontWeight) : 3;
    rows.push({
      stop: meta.stop,
      mode: meta.mode,
      lang: meta.lang,
      project: meta.project,
      kind: target.kind,
      element: target.selector,
      text: target.text,
      ratio99: result.ratio99,
      median: result.median,
      limit,
      worstBg: formatRgb(result.worstBg),
    });
  }

  return { rows, unmeasurable };
}

function formatReport(rows: readonly MeasurementRow[], failures: readonly MeasurementRow[]): string {
  const lines: string[] = [];
  lines.push(`Measured ${rows.length} elements (${failures.length} below limit).`);

  // Lowest ratio per stop and mode (split text vs non-text)
  const lowest = new Map<string, MeasurementRow>();
  for (const r of rows) {
    const key = `${r.project} | ${r.mode} | ${r.stop} | ${r.kind === "text" ? "text" : "ui"}`;
    const prev = lowest.get(key);
    if (!prev || r.ratio99 < prev.ratio99) lowest.set(key, r);
  }
  lines.push("Lowest ratio per stop/mode:");
  for (const [key, r] of lowest) {
    lines.push(
      `  ${key}: ${r.ratio99.toFixed(2)} (med ${r.median.toFixed(2)}, limit ${r.limit}) ${r.element} "${r.text}" bg=${r.worstBg}`,
    );
  }

  if (failures.length > 0) {
    lines.push("Below limit:");
    lines.push("stop | mode | lang | project | kind | element | text | ratio99 | median | limit | worstBg");
    for (const f of failures) {
      lines.push(
        `${f.stop} | ${f.mode} | ${f.lang} | ${f.project} | ${f.kind} | ${f.element} | ${f.text} | ${f.ratio99.toFixed(2)} | ${f.median.toFixed(2)} | ${f.limit} | ${f.worstBg}`,
      );
    }
  }
  return lines.join("\n");
}

test.describe("contrast of text and controls over the 3D scene", () => {
  test.setTimeout(SOFTWARE ? 240_000 : 120_000);

  for (const mode of ["day", "night"] as const) {
    test(`all 4 stops in both languages (${mode})`, async ({ page }, testInfo) => {
      const project = testInfo.project.name;
      await openFrozenScene(page, mode === "night");

      const allRows: MeasurementRow[] = [];
      const allUnmeasurable: string[] = [];
      let currentLang: "tr" | "en" = "tr";

      const setLanguage = async (lang: "tr" | "en") => {
        if (currentLang === lang) return;
        await page.evaluate(() => {
          document.querySelector<HTMLElement>("#lang")?.click();
        });
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await advance(page, 2);
        await settle(page);
        currentLang = lang;
      };

      for (const [stopIndex, stopName] of STOPS.entries()) {
        if (stopIndex > 0) await goToStop(page, stopIndex);

        // Alternate language order so we switch #lang at most once per stop.
        const langs: readonly ("tr" | "en")[] = stopIndex % 2 === 0 ? ["tr", "en"] : ["en", "tr"];
        for (const lang of langs) {
          await setLanguage(lang);

          // 1. Top of page (scrollY = 0): header without its own background + all stage overlays.
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
          await settle(page);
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
            { x: 0, y: 0, width: vw, height: 60 },
          );
          allRows.push(...headerSnap.rows);
          allUnmeasurable.push(...headerSnap.unmeasurable);

          // Return to top before switching language or moving to the next stop.
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
          await settle(page);
        }
      }

      const failures = allRows.filter((r) => r.ratio99 + 0.01 < r.limit);
      const report = formatReport(allRows, failures);
      console.log(`\n=== SCENE CONTRAST (${project} / ${mode}) ===\n${report}\n`);

      expect(allUnmeasurable, `Unmeasurable elements (${project} / ${mode})`).toEqual([]);
      expect(failures, `Contrast failures (${project} / ${mode}):\n${report}`).toEqual([]);
    });
  }
});
