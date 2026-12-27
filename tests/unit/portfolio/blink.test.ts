import { describe, expect, it } from "vitest";

import {
  BASELINE_OPENNESS,
  buildCurvePath,
  buildFinalSamples,
  createBaselineSamples,
  sampleEyeOpenness,
} from "../../../src/demos/turnike/blink";

describe("turnike blink logic", () => {
  it("stays flat for photo mode", () => {
    expect(sampleEyeOpenness("foto", 700)).toEqual({
      openness: BASELINE_OPENNESS,
      eyeScale: 1,
    });
  });

  it("dips eye openness around 700ms in live mode", () => {
    const start = sampleEyeOpenness("canli", 0);
    const blink = sampleEyeOpenness("canli", 700);
    expect(blink.openness).toBeLessThan(0.1);
    expect(blink.eyeScale).toBeLessThan(0.2);
    expect(start.openness).toBeGreaterThan(0.25);
  });

  it("builds a valid SVG path across 300px width", () => {
    const path = buildCurvePath(createBaselineSamples());
    expect(path.startsWith("M0.0 22.0")).toBe(true);
    expect(path.endsWith("L300.0 22.0")).toBe(true);
  });

  it("produces final samples with a dip for live mode and flat for photo mode", () => {
    const live = buildFinalSamples("canli");
    const photo = buildFinalSamples("foto");
    expect(Math.min(...live)).toBeLessThan(0.1);
    expect(photo.every((v) => v === BASELINE_OPENNESS)).toBe(true);
  });
});
