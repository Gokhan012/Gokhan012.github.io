import { describe, expect, it } from "vitest";

import {
  clamp,
  computeFrameRate,
  hexToRgb,
  isWinter,
  lerp,
  nextNewYear,
  rgba,
  smoothstep,
  timeOfDay,
} from "../../../src/face/math";

describe("face math and colour helpers", () => {
  it("clamps, interpolates, and smoothsteps values", () => {
    expect(clamp(-2, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
    expect(clamp(5, 0, 1)).toBe(1);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(smoothstep(0, 1, 0)).toBe(0);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
    expect(smoothstep(0, 1, 1)).toBe(1);
  });

  it("converts hex colours to rgb tuples and rgba strings", () => {
    expect(hexToRgb("#f7ead2")).toEqual([247, 234, 210]);
    expect(hexToRgb("#1d1926")).toEqual([29, 25, 38]);
    expect(rgba([29.4, 25.6, 38.1], 0.5)).toBe("rgba(29,26,38,0.5)");
  });
});

describe("season and time of day", () => {
  it("maps hours to morning, day, evening, and night", () => {
    expect(timeOfDay(5)).toBe("night");
    expect(timeOfDay(6)).toBe("morning");
    expect(timeOfDay(9)).toBe("morning");
    expect(timeOfDay(10)).toBe("day");
    expect(timeOfDay(16)).toBe("day");
    expect(timeOfDay(17)).toBe("evening");
    expect(timeOfDay(19)).toBe("evening");
    expect(timeOfDay(20)).toBe("night");
    expect(timeOfDay(23)).toBe("night");
  });

  it("detects winter months (Dec, Jan, Feb)", () => {
    expect(isWinter(11)).toBe(true);
    expect(isWinter(0)).toBe(true);
    expect(isWinter(1)).toBe(true);
    expect(isWinter(2)).toBe(false);
    expect(isWinter(6)).toBe(false);
    expect(isWinter(10)).toBe(false);
  });

  it("returns next year in December and current year otherwise", () => {
    expect(nextNewYear(new Date(2026, 11, 31))).toBe(2027);
    expect(nextNewYear(new Date(2027, 0, 1))).toBe(2027);
  });
});

describe("computeFrameRate", () => {
  const idleBase = {
    t: 10,
    state: "waiting",
    stateStart: 0,
    actId: null,
    isSlowAct: false,
    transitionStart: null,
    shake: 0,
    love: 0,
    emotionStrength: 0,
    hasLookTarget: false,
    blinkT: [-9, -9] as const,
    nextBlink: 15,
    hasActiveParticle: false,
    hasLayers: false,
  };

  it("returns 30 fps for calm waiting and 15 fps for settled sleeping", () => {
    expect(computeFrameRate(idleBase)).toBe(30);
    expect(computeFrameRate({ ...idleBase, state: "sleeping" })).toBe(15);
  });

  it("returns 60 fps during active acts, blinks, transitions, or non-waiting states", () => {
    expect(computeFrameRate({ ...idleBase, actId: "dance" })).toBe(60);
    expect(computeFrameRate({ ...idleBase, actId: "read", isSlowAct: true })).toBe(30);
    expect(computeFrameRate({ ...idleBase, state: "found" })).toBe(60);
    expect(computeFrameRate({ ...idleBase, hasLookTarget: true })).toBe(60);
    expect(computeFrameRate({ ...idleBase, t: 10, blinkT: [9.9, 9.9] })).toBe(60);
    expect(computeFrameRate({ ...idleBase, state: "sleeping", t: 0.5, stateStart: 0 })).toBe(60);
  });
});
