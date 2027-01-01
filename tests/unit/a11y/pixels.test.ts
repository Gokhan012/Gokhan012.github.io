import { describe, expect, it } from "vitest";

import type { Image } from "../../baseline/png.ts";
import type { Rgba } from "./contrast.ts";
import { formatRgb, measureElementContrast, summarizeRatios } from "./pixels.ts";

function makeImage(width: number, height: number, fill: (x: number, y: number) => [number, number, number]): Image {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = fill(x, y);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}

function paintRect(
  img: Image,
  x0: number,
  y0: number,
  w: number,
  h: number,
  color: [number, number, number],
): Image {
  const data = new Uint8Array(img.data);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || x >= img.width || y < 0 || y >= img.height) continue;
      const i = (y * img.width + x) * 4;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
    }
  }
  return { width: img.width, height: img.height, data };
}

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };

describe("measureElementContrast", () => {
  it("measures known colours accurately (white on black = 21:1)", () => {
    const bg = makeImage(40, 40, () => [0, 0, 0]);
    const fg = paintRect(bg, 10, 10, 10, 10, [255, 255, 255]);

    const result = measureElementContrast(fg, bg, [{ x: 8, y: 8, width: 14, height: 14 }], WHITE, { padCss: 2 });
    expect(result).not.toBeNull();
    expect(result?.glyphPixels).toBe(100);
    expect(result?.ratio99).toBeCloseTo(21, 2);
    expect(result?.median).toBeCloseTo(21, 2);
    expect(result?.min).toBeCloseTo(21, 2);
    expect(result ? formatRgb(result.worstBg) : "").toBe("rgb(0,0,0)");
  });

  it("applies foreground alpha (ancestor opacity) over the measured background", () => {
    const bg = makeImage(40, 40, () => [0, 0, 0]);
    const fg = paintRect(bg, 10, 10, 8, 8, [128, 128, 128]);
    const halfWhite: Rgba = { r: 255, g: 255, b: 255, a: 0.5 };

    const result = measureElementContrast(fg, bg, [{ x: 8, y: 8, width: 12, height: 12 }], halfWhite, { padCss: 0 });
    expect(result).not.toBeNull();
    // 50% white over black is rgb(127.5, 127.5, 127.5), luminance ~0.214, contrast ~5.28
    expect(result?.ratio99).toBeGreaterThan(5.0);
    expect(result?.ratio99).toBeLessThan(5.5);
  });

  it("handles a half light, half dark background: 99% reflects the worse half, median sits between", () => {
    // Left half dark (0,0,0), right half light (200,200,200)
    const bg = makeImage(60, 20, (x) => (x < 30 ? [0, 0, 0] : [200, 200, 200]));
    // White glyph spanning x = 10..50 (20px over dark, 20px over light)
    const fg = paintRect(bg, 10, 6, 40, 8, [255, 255, 255]);

    const result = measureElementContrast(fg, bg, [{ x: 8, y: 4, width: 44, height: 12 }], WHITE, { padCss: 0 });
    expect(result).not.toBeNull();
    expect(result?.glyphPixels).toBe(320);
    // White on rgb(200,200,200) has contrast ~1.71; white on black has 21.
    expect(result?.ratio99).toBeCloseTo(1.71, 1);
    expect(result?.min).toBeCloseTo(1.71, 1);
    // Exactly half are 1.71 and half are 21 -> median is average (~11.35)
    expect(result?.median).toBeCloseTo((1.71 + 21) / 2, 0);
    expect(result ? formatRgb(result.worstBg) : "").toBe("rgb(200,200,200)");
  });

  it("enforces the 99% rule so a single noisy pixel does not decide the result", () => {
    // 20x10 = 200 dark pixels, with 1 bright noisy pixel inside the glyph
    const bg = makeImage(40, 30, (x, y) => (x === 15 && y === 12 ? [255, 255, 255] : [0, 0, 0]));
    // White glyph covering x = 10..30, y = 10..20 (200 pixels; 199 differ, 1 matches bg white)
    // Use black glyph on white background with 1 black noisy pixel under dilation instead:
    const lightBg = makeImage(40, 30, (x, y) => (x === 10 && y === 9 ? [0, 0, 0] : [255, 255, 255]));
    const darkFg = paintRect(lightBg, 10, 10, 20, 10, [0, 0, 0]);

    const result = measureElementContrast(darkFg, lightBg, [{ x: 10, y: 10, width: 20, height: 10 }], BLACK, {
      padCss: 2,
    });
    expect(result).not.toBeNull();
    // Min sees the single black background pixel (ratio 1), but 99% ignores that single pixel (ratio 21).
    expect(result?.min).toBeCloseTo(1, 2);
    expect(result?.ratio99).toBeCloseTo(21, 2);
    expect(bg.width).toBe(40);
  });

  it("fails the 99% rule when more than 1% of pixels are low contrast", () => {
    const samples = [
      { ratio: 2.0, bg: WHITE },
      { ratio: 2.0, bg: WHITE },
      ...Array.from({ length: 98 }, () => ({ ratio: 10.0, bg: BLACK })),
    ];
    const summary = summarizeRatios(samples);
    expect(summary.ratio99).toBe(2.0);
    expect(summary.median).toBe(10.0);
  });

  it("respects device scale factor and excludeRects (e.g. border without inner text)", () => {
    // 2x image: 80x80 pixels = 40x40 CSS pixels
    const bg = makeImage(80, 80, () => [20, 20, 20]);
    // Outer border at CSS 5..35, inner text at CSS 12..28
    let fg = paintRect(bg, 10, 10, 60, 4, [255, 255, 255]); // top border
    fg = paintRect(fg, 24, 24, 32, 32, [255, 255, 255]); // inner text

    const borderOnly = measureElementContrast(fg, bg, [{ x: 5, y: 5, width: 30, height: 30 }], WHITE, {
      scale: 2,
      padCss: 1,
      excludeRects: [{ x: 12, y: 12, width: 16, height: 16 }],
    });
    expect(borderOnly).not.toBeNull();
    // Only the 60x4 = 240 border pixels should be counted, not the 32x32 = 1024 inner text pixels.
    expect(borderOnly?.glyphPixels).toBe(240);
  });

  it("returns null when no pixels differ", () => {
    const bg = makeImage(20, 20, () => [50, 50, 50]);
    expect(measureElementContrast(bg, bg, [{ x: 2, y: 2, width: 10, height: 10 }], WHITE)).toBeNull();
  });

  it("returns null (unmeasurable) when text has nearly the same colour as its background", () => {
    const bg = makeImage(30, 20, () => [252, 252, 252]);
    const fg = paintRect(bg, 6, 5, 16, 10, [255, 255, 255]);
    expect(measureElementContrast(fg, bg, [{ x: 4, y: 4, width: 20, height: 12 }], WHITE)).toBeNull();
  });

  it("ignores soft-edge rasterisation differences (10-20) on a bright ring outside the 2px zone", () => {
    // Dark background rgb(13,28,25), gold ring at y=0..6, soft edge at y=7..8, white letters at y=12..19.
    // The ring ends 4px above the letters (outside padCss=2), while the text line box starts at y=6.
    const bg = makeImage(40, 24, (_x, y) => {
      if (y <= 6) return [240, 194, 106];
      if (y === 7) return [130, 112, 66];
      if (y === 8) return [40, 46, 35];
      return [13, 28, 25];
    });
    // Letters in `withFg` at y=12..19, PLUS rasterisation jitter of 10-20 on the ring's soft edge at y=7..8.
    let withFg = paintRect(bg, 8, 12, 24, 8, [255, 255, 255]);
    withFg = paintRect(withFg, 8, 7, 24, 1, [148, 126, 78]); // +18, +14, +12 jitter on soft edge
    withFg = paintRect(withFg, 8, 8, 24, 1, [54, 58, 45]); // +14, +12, +10 jitter on soft edge

    const result = measureElementContrast(withFg, bg, [{ x: 6, y: 6, width: 28, height: 16 }], WHITE, {
      padCss: 2,
    });
    expect(result).not.toBeNull();
    // Only the 24x8 = 192 letter pixels are counted; the jittered ring edge is ignored.
    expect(result?.glyphPixels).toBe(192);
    expect(result?.ratio99).toBeGreaterThan(15);
    expect(result ? formatRgb(result.worstBg) : "").toBe("rgb(13,28,25)");
  });

  it("still fails when letters really touch a bright area", () => {
    // Gold band at y=0..9; white letters at y=10..17 directly touching the gold band.
    const bg = makeImage(40, 24, (_x, y) => (y <= 9 ? [240, 194, 106] : [13, 28, 25]));
    const withFg = paintRect(bg, 8, 10, 24, 8, [255, 255, 255]);

    const result = measureElementContrast(withFg, bg, [{ x: 6, y: 8, width: 28, height: 12 }], WHITE, {
      padCss: 2,
    });
    expect(result).not.toBeNull();
    expect(result?.glyphPixels).toBe(192);
    // Dilation of 2px from y=10 reaches y=8..9 (gold), pulling ratio99 down to ~1.66.
    expect(result?.ratio99).toBeCloseTo(1.66, 1);
    expect(result ? formatRgb(result.worstBg) : "").toBe("rgb(240,194,106)");
  });
});
