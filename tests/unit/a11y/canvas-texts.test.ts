import { describe, expect, it } from "vitest";

import { looks as laptopLooks } from "../../../src/scene/laptop/pictures.ts";
import { looks as phoneLooks } from "../../../src/scene/phone/pages.ts";
import { compositeOver, contrastRatio, parseCssColor, type Rgba } from "./contrast.ts";

interface CanvasTextPair {
  screen: string;
  view: string;
  label: string;
  fg: string;
  bg: string;
  /** Optional semi-transparent surface drawn over `bg` before the text. */
  surface?: string;
  /** Minimum WCAG AA ratio: 3 for large display headings, 4.5 for regular text. */
  limit: 3 | 4.5;
}

function parseColor(raw: string): Rgba {
  const trimmed = raw.trim();
  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      const [h0 = "0", h1 = "0", h2 = "0"] = hex;
      const r = parseInt(h0 + h0, 16);
      const g = parseInt(h1 + h1, 16);
      const b = parseInt(h2 + h2, 16);
      return { r, g, b, a: 1 };
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return { r, g, b, a: 1 };
    }
  }
  const parsed = parseCssColor(trimmed);
  if (!parsed) throw new Error(`Cannot parse color "${raw}"`);
  return parsed;
}

function toHex(c: Rgba): string {
  const hex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");
  return `#${hex(c.r)}${hex(c.g)}${hex(c.b)}`;
}

/** Samples an evenly spaced linear gradient at `t` in [0, 1]. */
function sampleGradient(stops: readonly string[], t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const f = scaled - idx;
  const stopA = stops[idx];
  const stopB = stops[idx + 1];
  if (!stopA || !stopB) throw new Error("Gradient needs at least two stops");
  const a = parseColor(stopA);
  const b = parseColor(stopB);
  return toHex({
    r: a.r + (b.r - a.r) * f,
    g: a.g + (b.g - a.g) * f,
    b: a.b + (b.b - a.b) * f,
    a: 1,
  });
}

function effectiveBg(pair: CanvasTextPair): Rgba {
  const base = parseColor(pair.bg);
  if (!pair.surface) return base;
  return compositeOver(parseColor(pair.surface), base);
}

function buildPairs(): CanvasTextPair[] {
  const pairs: CanvasTextPair[] = [];

  // 1. Laptop slides, details, and taskbar (src/scene/laptop/page.ts + pictures.ts)
  for (const [id, look] of Object.entries(laptopLooks)) {
    const dark = !look.ink;
    const ink = look.ink ?? "#fff";
    const bg = look.background;
    const accent = look.accent;

    // Slide view
    pairs.push(
      { screen: "laptop", view: `slide:${id}`, label: "title", fg: ink, bg, limit: 3 },
      { screen: "laptop", view: `slide:${id}`, label: "summary", fg: ink, bg, limit: 4.5 },
      { screen: "laptop", view: `slide:${id}`, label: "tools", fg: accent, bg, limit: 4.5 },
    );

    // Details view
    const pillSurface = dark ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.09)";
    pairs.push(
      { screen: "laptop", view: `details:${id}`, label: "title", fg: ink, bg, limit: 3 },
      { screen: "laptop", view: `details:${id}`, label: "about/points", fg: ink, bg, limit: 4.5 },
      { screen: "laptop", view: `details:${id}`, label: "tools pill", fg: ink, bg, surface: pillSurface, limit: 4.5 },
      { screen: "laptop", view: `details:${id}`, label: "slide counter", fg: ink, bg, limit: 4.5 },
    );

    // Taskbar (drawn over every slide/details/question)
    const barSurface = dark ? "rgba(6,9,14,0.72)" : "rgba(255,255,255,0.78)";
    const barInk = dark ? "#e8edf4" : "#23272e";
    pairs.push(
      { screen: "laptop", view: `taskbar:${id}`, label: "GA badge", fg: dark ? "#0b0f16" : "#fff", bg: accent, limit: 4.5 },
      { screen: "laptop", view: `taskbar:${id}`, label: "clock", fg: barInk, bg, surface: barSurface, limit: 4.5 },
    );
  }

  // Shared taskbar icons (independent of slide)
  pairs.push(
    { screen: "laptop", view: "taskbar", label: "code icon ‹›", fg: "#fff", bg: "#2f6fd0", limit: 4.5 },
    { screen: "laptop", view: "taskbar", label: "terminal icon >_", fg: "#8ff0c8", bg: "#20242b", limit: 4.5 },
  );

  // 2. Laptop project pictures (src/scene/laptop/pictures.ts)
  pairs.push(
    { screen: "laptop", view: "picture:tanikode", label: "code keyword", fg: "#ffd479", bg: "#14213a", limit: 4.5 },
    { screen: "laptop", view: "picture:tanikode", label: "code text", fg: "#d7e3f5", bg: "#14213a", limit: 4.5 },
    { screen: "laptop", view: "picture:tanikode", label: "highlighted code keyword", fg: "#ffd479", bg: "#1f3d63", limit: 4.5 },
    { screen: "laptop", view: "picture:tanikode", label: "highlighted code text", fg: "#d7e3f5", bg: "#1f3d63", limit: 4.5 },
    { screen: "laptop", view: "picture:tanikode", label: "question", fg: "#39c5ee", bg: "#0a1220", limit: 4.5 },
    { screen: "laptop", view: "picture:tanikode", label: "proof", fg: "#7fe0b0", bg: "#0a1220", limit: 4.5 },

    { screen: "laptop", view: "picture:fiksera", label: "vote badge 1 (128)", fg: "#fff", bg: "#d9541e", limit: 4.5 },
    { screen: "laptop", view: "picture:fiksera", label: "vote badge 2 (94)", fg: "#fff", bg: "#2f7f79", limit: 4.5 },
    { screen: "laptop", view: "picture:fiksera", label: "vote badge 3 (71)", fg: "#fff", bg: "#8a4fb0", limit: 4.5 },
    { screen: "laptop", view: "picture:fiksera", label: "idea title", fg: "#2a1a12", bg: "#fff", limit: 4.5 },

    { screen: "laptop", view: "picture:kutu", label: "unlocked label", fg: "#8ff0c8", bg: "#12352f", limit: 4.5 },
    { screen: "laptop", view: "picture:turnike", label: "live pill", fg: "#0c2a22", bg: "#5fe3b1", limit: 4.5 },
    { screen: "laptop", view: "picture:smart", label: "copy button", fg: "#20242c", bg: "#fff", limit: 4.5 },
  );

  // 3. Laptop question demo (src/scene/laptop/question.ts)
  pairs.push(
    { screen: "laptop", view: "question", label: "T badge", fg: "#0d1626", bg: "#39c5ee", limit: 4.5 },
    { screen: "laptop", view: "question", label: "TanıKode title", fg: "#fff", bg: "#0d1626", limit: 3 },
    { screen: "laptop", view: "question", label: "sample demo tag", fg: "#9fb2cd", bg: "#0d1626", limit: 4.5 },
    { screen: "laptop", view: "question", label: "prompt chevron ›", fg: "#39c5ee", bg: "#1b2b49", limit: 4.5 },
    { screen: "laptop", view: "question", label: "prompt question", fg: "#fff", bg: "#1b2b49", limit: 4.5 },
    { screen: "laptop", view: "question", label: "code filename", fg: "#9fb2cd", bg: "#14213a", limit: 4.5 },
    { screen: "laptop", view: "question", label: "line numbers", fg: "#7f92b0", bg: "#14213a", limit: 4.5 },
    {
      screen: "laptop",
      view: "question",
      label: "line numbers (marked row)",
      fg: "#7f92b0",
      bg: "#14213a",
      surface: "rgba(255,212,121,0.2)",
      limit: 4.5,
    },
    { screen: "laptop", view: "question", label: "code line", fg: "#d7e3f5", bg: "#14213a", limit: 4.5 },
    {
      screen: "laptop",
      view: "question",
      label: "marked code line",
      fg: "#ffd479",
      bg: "#14213a",
      surface: "rgba(255,212,121,0.2)",
      limit: 4.5,
    },
    { screen: "laptop", view: "question", label: "status searching/checking", fg: "#39c5ee", bg: "#0d1626", limit: 4.5 },
    { screen: "laptop", view: "question", label: "status verified", fg: "#7fe0b0", bg: "#0d1626", limit: 4.5 },
    { screen: "laptop", view: "question", label: "status not found", fg: "#ffd479", bg: "#0d1626", limit: 4.5 },
    { screen: "laptop", view: "question", label: "evidence file (confirmed)", fg: "#fff", bg: "#14213a", limit: 4.5 },
    { screen: "laptop", view: "question", label: "evidence line (confirmed)", fg: "#9fb2cd", bg: "#14213a", limit: 4.5 },
    { screen: "laptop", view: "question", label: "evidence file (refused)", fg: "#c9a3a3", bg: "#2b1f2c", limit: 4.5 },
    { screen: "laptop", view: "question", label: "evidence note (refused)", fg: "#ff9b86", bg: "#2b1f2c", limit: 4.5 },
    { screen: "laptop", view: "question", label: "answer text", fg: "#08131f", bg: "#39c5ee", limit: 4.5 },
  );

  // 4. Speaker screen (src/scene/laptop/speaker.ts)
  // Background is a diagonal gradient from #141a26 to #0b0e14; #141a26 is the lighter (worst-case) end.
  pairs.push(
    { screen: "speaker", view: "speaker", label: "song title", fg: "#fff", bg: "#141a26", limit: 3 },
    { screen: "speaker", view: "speaker", label: "artist name", fg: "#a9b4c4", bg: "#141a26", limit: 4.5 },
  );

  // 5. Phone home screen (src/scene/phone/pages.ts -> drawHome)
  const homeStops = ["#1c2f5e", "#7a4a78", "#e88a5c", "#f6c48a"] as const;
  const homeAt = (y: number) => sampleGradient(homeStops, y / 1430);
  pairs.push(
    { screen: "phone", view: "phone:home", label: "status bar time", fg: "#fff", bg: homeAt(54), limit: 4.5 },
    { screen: "phone", view: "phone:home", label: "big clock", fg: "#fff", bg: homeAt(292), limit: 3 },
    { screen: "phone", view: "phone:home", label: "date", fg: "#fff", bg: homeAt(352), limit: 4.5 },
    {
      screen: "phone",
      view: "phone:home",
      label: "myApps banner title",
      fg: "#fff",
      bg: homeAt(470),
      surface: "rgba(12,18,40,0.42)",
      limit: 4.5,
    },
    {
      screen: "phone",
      view: "phone:home",
      label: "tapAnIcon banner subtitle",
      fg: "rgba(255,255,255,0.85)",
      bg: homeAt(511),
      surface: "rgba(12,18,40,0.42)",
      limit: 4.5,
    },
    // Row 0 icons (crewup, kutu) have labels at y = 862 over the sky gradient
    { screen: "phone", view: "phone:home", label: "row-0 app label (y=862)", fg: "#fff", bg: homeAt(862), limit: 4.5 },
    // Row 1 icon (robot) has label at y = 1184 over the second hill (#6b3a5e)
    { screen: "phone", view: "phone:home", label: "row-1 app label (y=1184)", fg: "#fff", bg: "#6b3a5e", limit: 4.5 },
  );

  // 6. Phone app intro & about screens (src/scene/phone/pages.ts -> drawIntro, drawAbout)
  const DARK = "#14201e";
  const PAPER = "#fbfaf7";
  for (const [id, { accent, top }] of Object.entries(phoneLooks)) {
    const topMid = sampleGradient(top, 0.5);
    // Intro
    pairs.push(
      { screen: "phone", view: `phone:intro:${id}`, label: "status bar time", fg: "#fff", bg: top[0], limit: 4.5 },
      { screen: "phone", view: `phone:intro:${id}`, label: "app name", fg: DARK, bg: PAPER, limit: 3 },
      { screen: "phone", view: `phone:intro:${id}`, label: "app kind", fg: accent, bg: PAPER, limit: 4.5 },
      { screen: "phone", view: `phone:intro:${id}`, label: "description", fg: "#37423f", bg: PAPER, limit: 4.5 },
      { screen: "phone", view: `phone:intro:${id}`, label: "points", fg: DARK, bg: PAPER, limit: 4.5 },
      { screen: "phone", view: `phone:intro:${id}`, label: "state", fg: DARK, bg: "#eeece5", limit: 4.5 },
      { screen: "phone", view: `phone:intro:${id}`, label: "tools", fg: "#4d5854", bg: "#eeece5", limit: 4.5 },
      { screen: "phone", view: `phone:intro:${id}`, label: "about button", fg: "#fff", bg: accent, limit: 4.5 },
    );

    // About
    pairs.push(
      { screen: "phone", view: `phone:about:${id}`, label: "status bar time", fg: "#fff", bg: top[0], limit: 4.5 },
      { screen: "phone", view: `phone:about:${id}`, label: "header name (mid)", fg: "#fff", bg: topMid, limit: 3 },
      { screen: "phone", view: `phone:about:${id}`, label: "header subtitle (mid)", fg: "#fff", bg: topMid, limit: 4.5 },
      { screen: "phone", view: `phone:about:${id}`, label: "section title", fg: accent, bg: PAPER, limit: 4.5 },
      { screen: "phone", view: `phone:about:${id}`, label: "section body", fg: "#2b3532", bg: PAPER, limit: 4.5 },
      { screen: "phone", view: `phone:about:${id}`, label: "tools heading", fg: DARK, bg: PAPER, limit: 4.5 },
      { screen: "phone", view: `phone:about:${id}`, label: "tools text", fg: "#4d5854", bg: PAPER, limit: 4.5 },
    );
  }

  // 7. CrewUp sample screen shown on the laptop (src/scene/phone/pages.ts -> drawCrewUpSample)
  pairs.push(
    { screen: "phone", view: "crewup-sample", label: "status bar time", fg: "#1d1926", bg: "#ffb36b", limit: 4.5 },
    { screen: "phone", view: "crewup-sample", label: "title", fg: "#10202c", bg: "#f6f9fe", limit: 3 },
    { screen: "phone", view: "crewup-sample", label: "summary", fg: "#4b5f70", bg: "#f6f9fe", limit: 4.5 },
    { screen: "phone", view: "crewup-sample", label: "task name", fg: "#10202c", bg: "#fff", limit: 4.5 },
    { screen: "phone", view: "crewup-sample", label: "task assignee", fg: "#4b5f70", bg: "#fff", limit: 4.5 },
    { screen: "phone", view: "crewup-sample", label: "owed label", fg: "#fff", bg: "#0072dd", limit: 4.5 },
    { screen: "phone", view: "crewup-sample", label: "owed amount", fg: "#fff", bg: "#0072dd", limit: 3 },
    { screen: "phone", view: "crewup-sample", label: "remind button", fg: "#0072dd", bg: "#fff", limit: 4.5 },
    { screen: "phone", view: "crewup-sample", label: "active tab", fg: "#0072dd", bg: "#f6f9fe", limit: 4.5 },
    { screen: "phone", view: "crewup-sample", label: "inactive tab", fg: "#66798a", bg: "#f6f9fe", limit: 4.5 },
  );

  return pairs;
}

describe("canvas texture text contrast (laptop, phone, speaker)", () => {
  it("every text/ground pair meets WCAG AA contrast", () => {
    const results = buildPairs().map((pair) => {
      const fg = parseColor(pair.fg);
      const bg = effectiveBg(pair);
      const ratio = contrastRatio(fg, bg);
      return { ...pair, resolvedBg: toHex(bg), ratio };
    });

    const sorted = [...results].sort((a, b) => a.ratio - b.ratio);
    const worst24 = sorted.slice(0, 24);
    const failures = sorted.filter((r) => r.ratio + 0.01 < r.limit);

    const summary = [
      `Checked ${results.length} canvas text/ground pairs (${failures.length} below limit).`,
      "Worst 24 pairs:",
      ...worst24.map(
        (r, i) =>
          `  ${String(i + 1).padStart(2)}. ${r.ratio.toFixed(2)} (limit ${r.limit}) | ${r.view} | ${r.label} | fg=${r.fg} bg=${r.resolvedBg}`,
      ),
    ].join("\n");
    console.log(`\n=== CANVAS TEXT CONTRAST ===\n${summary}\n`);

    expect(failures, `Canvas text contrast failures:\n${summary}`).toEqual([]);
  });
});
