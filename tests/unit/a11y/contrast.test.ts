import { describe, expect, it } from "vitest";

import {
  compositeOver,
  compositeStack,
  contrastRatio,
  isLargeText,
  parseCssColor,
  relativeLuminance,
  requiredContrast,
} from "./contrast";

describe("a11y contrast calculations", () => {
  it("parses rgb() and rgba() strings in comma and space syntax", () => {
    expect(parseCssColor("rgb(16, 35, 31)")).toEqual({ r: 16, g: 35, b: 31, a: 1 });
    expect(parseCssColor("rgba(255, 255, 255, 0.5)")).toEqual({ r: 255, g: 255, b: 255, a: 0.5 });
    expect(parseCssColor("rgb(16 35 31 / 20%)")).toEqual({ r: 16, g: 35, b: 31, a: 0.2 });
    expect(parseCssColor("transparent")).toBeNull();
  });

  it("computes relative luminance and contrast ratio for known pairs", () => {
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const white = { r: 255, g: 255, b: 255, a: 1 };
    expect(relativeLuminance(black)).toBe(0);
    expect(relativeLuminance(white)).toBe(1);
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
    expect(contrastRatio(white, white)).toBeCloseTo(1, 5);
  });

  it("alpha-composites semi-transparent foregrounds and background stacks", () => {
    const white = { r: 255, g: 255, b: 255, a: 1 };
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const halfBlack = { r: 0, g: 0, b: 0, a: 0.5 };
    const overWhite = compositeOver(halfBlack, white);
    expect(overWhite.r).toBeCloseTo(127.5, 5);
    expect(overWhite.a).toBe(1);

    const stack = compositeStack([{ r: 255, g: 255, b: 255, a: 0.5 }, halfBlack], white);
    expect(stack.r).toBeCloseTo(191.25, 5);
    expect(contrastRatio({ r: 255, g: 255, b: 255, a: 0.7 }, black)).toBeGreaterThan(9);
  });

  it("applies WCAG AA large text thresholds (24px normal, 18.66px bold)", () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(23.9, 400)).toBe(false);
    expect(isLargeText(18.66, 700)).toBe(true);
    expect(isLargeText(18.66, 600)).toBe(false);
    expect(requiredContrast(16, 400)).toBe(4.5);
    expect(requiredContrast(24, 400)).toBe(3);
    expect(requiredContrast(19, 700)).toBe(3);
  });
});
