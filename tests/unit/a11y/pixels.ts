import type { Image } from "../../baseline/png.ts";
import { compositeOver, contrastRatio, type Rgba } from "./contrast.ts";

export interface CssRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MeasureOptions {
  /** Device pixel ratio (image pixels per CSS pixel). Default: 1. */
  scale?: number;
  /** Radius around each differing glyph pixel to include as background, in CSS pixels. Default: 2. */
  padCss?: number;
  /** Minimum max-channel RGB difference to treat a pixel as part of the foreground. Default: 4. */
  diffThreshold?: number;
  /** Minimum projection coverage toward the composited ink colour to count as foreground. Default: 0.25. */
  minCoverage?: number;
  /** Regions (in CSS pixels) to ignore when finding foreground pixels, e.g. text inside a bordered button. */
  excludeRects?: readonly CssRect[];
}

export interface PixelContrastResult {
  /** Contrast ratio reached by at least 99% of sampled background pixels. */
  ratio99: number;
  /** Median contrast ratio across sampled background pixels. */
  median: number;
  /** Lowest contrast ratio across all sampled background pixels. */
  min: number;
  /** Number of foreground pixels detected from the image difference. */
  glyphPixels: number;
  /** Number of background pixels sampled (glyph pixels dilated by padCss). */
  samplePixels: number;
  /** Background colour at the 99% threshold (the worst pixel that decides ratio99). */
  worstBg: Rgba;
}

interface PixelBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function toPixelBox(rect: CssRect, scale: number, width: number, height: number): PixelBox | null {
  const x0 = Math.max(0, Math.floor(rect.x * scale));
  const y0 = Math.max(0, Math.floor(rect.y * scale));
  const x1 = Math.min(width, Math.ceil((rect.x + rect.width) * scale));
  const y1 = Math.min(height, Math.ceil((rect.y + rect.height) * scale));
  if (x1 <= x0 || y1 <= y0) return null;
  return { x0, y0, x1, y1 };
}

function insideAny(x: number, y: number, boxes: readonly PixelBox[]): boolean {
  for (const b of boxes) {
    if (x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1) return true;
  }
  return false;
}

/**
 * Summarizes per-pixel contrast samples using the 99% rule (at least 99% of pixels reach ratio99),
 * median, and minimum.
 */
export function summarizeRatios(
  samples: readonly { ratio: number; bg: Rgba }[],
): Pick<PixelContrastResult, "ratio99" | "median" | "min" | "worstBg"> {
  if (samples.length === 0) throw new Error("Cannot summarize empty contrast samples");
  const sorted = [...samples].sort((a, b) => a.ratio - b.ratio);
  const n = sorted.length;
  const p99Index = Math.floor(n * 0.01);
  const p99Sample = sorted[p99Index];
  const minSample = sorted[0];
  const mid = Math.floor(n / 2);
  const midHigh = sorted[mid];
  const midLow = sorted[mid - 1];
  if (!p99Sample || !minSample || !midHigh) throw new Error("Unexpected empty sample");
  const median = n % 2 === 1 ? midHigh.ratio : ((midLow?.ratio ?? midHigh.ratio) + midHigh.ratio) / 2;
  return {
    ratio99: p99Sample.ratio,
    median,
    min: minSample.ratio,
    worstBg: p99Sample.bg,
  };
}

/**
 * Measures contrast of an element's foreground colour against the rendered background pixels
 * directly under its differing pixels (glyphs, strokes, or borders) and within `padCss` CSS pixels
 * around them.
 *
 * Returns `null` when no foreground pixels differ between `withFg` and `withoutFg` inside `rects`.
 */
export function measureElementContrast(
  withFg: Image,
  withoutFg: Image,
  rects: readonly CssRect[],
  fg: Rgba,
  options: MeasureOptions = {},
): PixelContrastResult | null {
  if (withFg.width !== withoutFg.width || withFg.height !== withoutFg.height) {
    throw new Error(
      `Image size mismatch: ${withFg.width}x${withFg.height} vs ${withoutFg.width}x${withoutFg.height}`,
    );
  }
  const { width, height } = withFg;
  const scale = options.scale ?? 1;
  const padCss = options.padCss ?? 2;
  const threshold = options.diffThreshold ?? 4;
  const minCoverage = options.minCoverage ?? 0.25;
  const padPx = Math.max(0, Math.round(padCss * scale));

  const boxes = rects.map((r) => toPixelBox(r, scale, width, height)).filter((b): b is PixelBox => b !== null);
  if (boxes.length === 0) return null;

  const excludeBoxes = (options.excludeRects ?? [])
    .map((r) => toPixelBox(r, scale, width, height))
    .filter((b): b is PixelBox => b !== null);

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (const b of boxes) {
    if (b.x0 < minX) minX = b.x0;
    if (b.y0 < minY) minY = b.y0;
    if (b.x1 > maxX) maxX = b.x1;
    if (b.y1 > maxY) maxY = b.y1;
  }

  const maskX0 = Math.max(0, minX - padPx);
  const maskY0 = Math.max(0, minY - padPx);
  const maskX1 = Math.min(width, maxX + padPx);
  const maskY1 = Math.min(height, maxY + padPx);
  const maskW = maskX1 - maskX0;
  const maskH = maskY1 - maskY0;
  if (maskW <= 0 || maskH <= 0) return null;

  // Bit 1 = foreground pixel, Bit 2 = dilated sample pixel.
  const mask = new Uint8Array(maskW * maskH);
  const a = withFg.data;
  const b = withoutFg.data;
  let glyphPixels = 0;

  for (const box of boxes) {
    for (let y = box.y0; y < box.y1; y++) {
      for (let x = box.x0; x < box.x1; x++) {
        const mIdx = (y - maskY0) * maskW + (x - maskX0);
        if ((mask[mIdx] ?? 0) & 1) continue;
        if (excludeBoxes.length > 0 && insideAny(x, y, excludeBoxes)) continue;
        const pIdx = (y * width + x) * 4;
        const bgR = b[pIdx] ?? 0;
        const bgG = b[pIdx + 1] ?? 0;
        const bgB = b[pIdx + 2] ?? 0;
        const dr = (a[pIdx] ?? 0) - bgR;
        const dg = (a[pIdx + 1] ?? 0) - bgG;
        const db = (a[pIdx + 2] ?? 0) - bgB;
        if (Math.abs(dr) < threshold && Math.abs(dg) < threshold && Math.abs(db) < threshold) continue;
        const ink = fg.a < 1 ? compositeOver(fg, { r: bgR, g: bgG, b: bgB, a: 1 }) : fg;
        const ir = ink.r - bgR;
        const ig = ink.g - bgG;
        const ib = ink.b - bgB;
        const inkLenSq = ir * ir + ig * ig + ib * ib;
        if (inkLenSq <= 0) continue;
        const coverage = (dr * ir + dg * ig + db * ib) / inkLenSq;
        if (coverage >= minCoverage) {
          mask[mIdx] = (mask[mIdx] ?? 0) | 1;
          glyphPixels++;
        }
      }
    }
  }

  if (glyphPixels === 0) return null;

  // Precompute circular dilation offsets within Euclidean radius padPx.
  const offsets: [number, number][] = [];
  const r2 = padPx * padPx;
  for (let dy = -padPx; dy <= padPx; dy++) {
    for (let dx = -padPx; dx <= padPx; dx++) {
      if (dx * dx + dy * dy <= r2) offsets.push([dx, dy]);
    }
  }

  for (let my = 0; my < maskH; my++) {
    for (let mx = 0; mx < maskW; mx++) {
      if (!((mask[my * maskW + mx] ?? 0) & 1)) continue;
      for (const [dx, dy] of offsets) {
        const nx = mx + dx;
        const ny = my + dy;
        if (nx >= 0 && nx < maskW && ny >= 0 && ny < maskH) {
          const nIdx = ny * maskW + nx;
          mask[nIdx] = (mask[nIdx] ?? 0) | 2;
        }
      }
    }
  }

  const samples: { ratio: number; bg: Rgba }[] = [];
  for (let my = 0; my < maskH; my++) {
    const y = maskY0 + my;
    for (let mx = 0; mx < maskW; mx++) {
      if (!((mask[my * maskW + mx] ?? 0) & 2)) continue;
      const x = maskX0 + mx;
      const pIdx = (y * width + x) * 4;
      const bg: Rgba = {
        r: b[pIdx] ?? 0,
        g: b[pIdx + 1] ?? 0,
        b: b[pIdx + 2] ?? 0,
        a: 1,
      };
      samples.push({ ratio: contrastRatio(fg, bg), bg });
    }
  }

  if (samples.length === 0) return null;
  const summary = summarizeRatios(samples);
  return {
    ...summary,
    glyphPixels,
    samplePixels: samples.length,
  };
}

export function formatRgb(c: Pick<Rgba, "r" | "g" | "b">): string {
  return `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`;
}
