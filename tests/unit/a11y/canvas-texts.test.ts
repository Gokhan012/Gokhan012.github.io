import { describe, expect, it } from "vitest";

import { codeQuestions } from "../../../src/content/code-questions.ts";
import { slides } from "../../../src/content/laptop-slides.ts";
import type { Language, Localized } from "../../../src/content/types.ts";
import type { Draw, Say } from "../../../src/scene/drawing.ts";
import { drawPage, SCREEN as LAPTOP_SCREEN } from "../../../src/scene/laptop/page.ts";
import type { PictureSources } from "../../../src/scene/laptop/pictures.ts";
import { drawQuestion, questionDuration } from "../../../src/scene/laptop/question.ts";
import { SpeakerScreen } from "../../../src/scene/laptop/speaker.ts";
import {
  appIds,
  drawAbout,
  drawCrewUpSample,
  drawHome,
  drawIntro,
  HEIGHT as PHONE_HEIGHT,
  WIDTH as PHONE_WIDTH,
  type PageSources,
} from "../../../src/scene/phone/pages.ts";
import { contrastRatio, requiredContrast } from "./contrast.ts";
import { createRecordingCanvas, formatHex, type RecordingContext2D } from "./recording-canvas.ts";

/**
 * Display width of each 3D screen on a 430 px wide phone (in CSS pixels) divided by its canvas pixel width.
 * Used to convert canvas font sizes into rendered CSS pixels for the WCAG large-text threshold
 * (>= 24 px, or >= 18.66 px bold).
 */
const PHONE_430_SCALE = {
  /** Phone screen (640 x 1430) fills ~340 px wide in close view on a 430 px phone. */
  phone: 340 / PHONE_WIDTH,
  /** Laptop screen (1440 x 900) fills ~390 px wide in close view on a 430 px phone. */
  laptop: 390 / LAPTOP_SCREEN.width,
  /** Speaker 3.5" screen (620 x 470) fills ~180 px wide in close view on a 430 px phone. */
  speaker: 180 / 620,
  /** CrewUp sample (640 x 1430) is drawn at height 600*1.32 inside the 1440 px laptop screen. */
  crewUpSample: (390 / LAPTOP_SCREEN.width) * ((600 * 1.32) / PHONE_HEIGHT),
} as const;

/** Logo letters and purely decorative symbols exempt under WCAG 1.4.3. */
const EXEMPT: readonly { viewPrefix: string; text: string; reason: string }[] = [
  { viewPrefix: "laptop:", text: "GA", reason: "Logo letters (GA brand badge in taskbar)" },
  { viewPrefix: "laptop:", text: "‹›", reason: "Decorative taskbar code icon" },
  { viewPrefix: "laptop:", text: ">_", reason: "Decorative taskbar terminal icon" },
  { viewPrefix: "laptop:", text: "▲", reason: "Decorative vote arrow symbol in Fiksera illustration" },
  { viewPrefix: "laptop:question:", text: "T", reason: "Logo letter (TanıKode brand badge)" },
  { viewPrefix: "laptop:question:", text: "›", reason: "Decorative prompt chevron" },
];

interface CheckedText {
  view: string;
  lang: Language;
  text: string;
  fg: string;
  worstBg: string;
  canvasPx: number;
  shownPx: number;
  weight: number;
  ratio: number;
  limit: number;
}

const isExempt = (view: string, text: string) =>
  EXEMPT.some((e) => view.startsWith(e.viewPrefix) && text === e.text);

const sayFor = (lang: Language): Say => (entry: Localized) => entry[lang];

const DUMMY_SOURCES: PictureSources = {
  crewUp: {} as HTMLCanvasElement,
  face: {} as HTMLCanvasElement,
};

const DUMMY_LOGO = { complete: false, naturalWidth: 0 } as unknown as HTMLImageElement;

function evaluateContext(view: string, lang: Language, ctx: RecordingContext2D, scale: number): CheckedText[] {
  const out: CheckedText[] = [];
  for (const item of ctx.texts) {
    if (isExempt(view, item.text)) continue;
    let worstRatio = Infinity;
    let worstBg = item.samples[0]?.bg ?? { r: 0, g: 0, b: 0, a: 1 };
    for (const s of item.samples) {
      const r = contrastRatio(item.fg, s.bg);
      if (r < worstRatio) {
        worstRatio = r;
        worstBg = s.bg;
      }
    }
    const shownPx = item.fontSize * scale;
    const limit = requiredContrast(shownPx, item.fontWeight);
    out.push({
      view,
      lang,
      text: item.text.slice(0, 40),
      fg: item.fg.a < 0.999 ? `${formatHex(item.fg)}@${item.fg.a.toFixed(2)}` : formatHex(item.fg),
      worstBg: formatHex(worstBg),
      canvasPx: Math.round(item.fontSize),
      shownPx: Number(shownPx.toFixed(1)),
      weight: item.fontWeight,
      ratio: worstRatio,
      limit,
    });
  }
  return out;
}

function recordSpeaker(say: Say): RecordingContext2D {
  const { canvas, ctx } = createRecordingCanvas(620, 470);
  const globalDoc = globalThis as unknown as { document?: unknown };
  const hadDocument = "document" in globalDoc;
  const previousDocument = globalDoc.document;
  globalDoc.document = { createElement: () => canvas };
  try {
    const speaker = new SpeakerScreen(say);
    speaker.redraw();
    speaker.dispose();
  } finally {
    if (hadDocument) globalDoc.document = previousDocument;
    else delete globalDoc.document;
  }
  return ctx;
}

function runAllDrawings(): CheckedText[] {
  const results: CheckedText[] = [];

  for (const lang of ["tr", "en"] as const) {
    const say = sayFor(lang);
    const phoneSources: PageSources = {
      say,
      locale: () => (lang === "tr" ? "tr-TR" : "en-US"),
      crewUpLogo: DUMMY_LOGO,
    };

    // 1. Laptop slides and details (every slide)
    for (const [index, slide] of slides.entries()) {
      for (const mode of ["slide", "details"] as const) {
        const { canvas, ctx } = createRecordingCanvas(LAPTOP_SCREEN.width, LAPTOP_SCREEN.height);
        drawPage(canvas, index, mode, say, DUMMY_SOURCES);
        results.push(...evaluateContext(`laptop:${mode}:${slide.id}`, lang, ctx, PHONE_430_SCALE.laptop));
      }
    }

    // 2. Laptop question demo (every question, while working and at the end)
    for (const qIndex of codeQuestions.keys()) {
      const states = [
        { name: "working", time: 2500 },
        { name: "answer", time: questionDuration(qIndex) },
      ] as const;
      for (const { name, time } of states) {
        const { canvas, ctx } = createRecordingCanvas(LAPTOP_SCREEN.width, LAPTOP_SCREEN.height);
        drawPage(
          canvas,
          0,
          (c) => {
            drawQuestion(c, qIndex, time, say);
          },
          say,
          DUMMY_SOURCES,
        );
        results.push(...evaluateContext(`laptop:question:${qIndex}:${name}`, lang, ctx, PHONE_430_SCALE.laptop));
      }
    }

    // 3. Speaker screen
    const speakerCtx = recordSpeaker(say);
    results.push(...evaluateContext("speaker", lang, speakerCtx, PHONE_430_SCALE.speaker));

    // 4. Phone home screen
    {
      const { ctx } = createRecordingCanvas(PHONE_WIDTH, PHONE_HEIGHT);
      drawHome(ctx as unknown as Draw, phoneSources);
      results.push(...evaluateContext("phone:home", lang, ctx, PHONE_430_SCALE.phone));
    }

    // 5. Phone intro and about screens (every app)
    for (const id of appIds) {
      {
        const { ctx } = createRecordingCanvas(PHONE_WIDTH, PHONE_HEIGHT);
        drawIntro(ctx as unknown as Draw, id, phoneSources);
        results.push(...evaluateContext(`phone:intro:${id}`, lang, ctx, PHONE_430_SCALE.phone));
      }
      {
        const { ctx } = createRecordingCanvas(PHONE_WIDTH, PHONE_HEIGHT);
        drawAbout(ctx as unknown as Draw, id, phoneSources);
        results.push(...evaluateContext(`phone:about:${id}`, lang, ctx, PHONE_430_SCALE.phone));
      }
    }

    // 6. CrewUp sample screen (shown inside laptop slide)
    {
      const { ctx } = createRecordingCanvas(PHONE_WIDTH, PHONE_HEIGHT);
      drawCrewUpSample(ctx as unknown as Draw, say);
      results.push(...evaluateContext("phone:crewup-sample", lang, ctx, PHONE_430_SCALE.crewUpSample));
    }
  }

  return results;
}

describe("canvas texture text contrast (recorded from real drawing functions)", () => {
  it("every non-exempt drawn text meets WCAG AA contrast", () => {
    const all = runAllDrawings();
    expect(all.length).toBeGreaterThan(200);

    const failures = all.filter((r) => r.ratio + 0.01 < r.limit).sort((a, b) => a.ratio - b.ratio);
    const summary = [
      `Recorded ${all.length} drawn text items across TR/EN (${failures.length} below WCAG AA limit).`,
      "All failures:",
      ...failures.map(
        (r, i) =>
          `  ${String(i + 1).padStart(2)}. ${r.ratio.toFixed(2)} (limit ${r.limit}, ${r.shownPx}px w${r.weight}) | ${r.view} [${r.lang}] "${r.text}" | fg=${r.fg} bg=${r.worstBg}`,
      ),
    ].join("\n");
    console.log(`\n=== RECORDED CANVAS TEXT CONTRAST ===\n${summary}\n`);

    expect(failures, `Canvas text contrast failures:\n${summary}`).toEqual([]);
  });
});
