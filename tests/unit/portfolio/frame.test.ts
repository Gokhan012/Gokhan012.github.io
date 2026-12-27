import { describe, expect, it } from "vitest";

import {
  clampFrame,
  computeCrop,
  INITIAL_FRAME,
  MIN_FRAME_H,
  MIN_FRAME_W,
  moveFrame,
  resizeFrame,
  resizeFrameFromCorner,
} from "../../../src/demos/smartcapture/frame";

describe("SmartCapture frame logic", () => {
  it("clamps minimum width and height", () => {
    const clamped = clampFrame({ x: 0.2, y: 0.2, w: 0.05, h: 0.05 });
    expect(clamped.w).toBe(MIN_FRAME_W);
    expect(clamped.h).toBe(MIN_FRAME_H);
  });

  it("clamps position within bounds when moving", () => {
    expect(moveFrame(INITIAL_FRAME, -1, -1)).toEqual({
      x: 0,
      y: 0,
      w: INITIAL_FRAME.w,
      h: INITIAL_FRAME.h,
    });
    const bottomRight = moveFrame(INITIAL_FRAME, 1, 1);
    expect(bottomRight.x).toBeCloseTo(1 - INITIAL_FRAME.w);
    expect(bottomRight.y).toBeCloseTo(1 - INITIAL_FRAME.h);
  });

  it("resizes from keyboard and shifts inside bounds if needed", () => {
    const grown = resizeFrame({ x: 0.8, y: 0.7, w: 0.2, h: 0.3 }, 0.1, 0.1);
    expect(grown.w).toBeCloseTo(0.3);
    expect(grown.h).toBeCloseTo(0.4);
    expect(grown.x).toBeCloseTo(0.7);
    expect(grown.y).toBeCloseTo(0.6);
  });

  it("resizes from corner without exceeding the container edge", () => {
    const grown = resizeFrameFromCorner({ x: 0.7, y: 0.6, w: 0.2, h: 0.3 }, 0.5, 0.5);
    expect(grown.x).toBeCloseTo(0.7);
    expect(grown.y).toBeCloseTo(0.6);
    expect(grown.w).toBeCloseTo(0.3);
    expect(grown.h).toBeCloseTo(0.4);
  });

  it("computes source crop coordinates for object-fit cover", () => {
    const crop = computeCrop({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 800, 500, 1600, 1000);
    expect(crop).toEqual({ sx: 400, sy: 250, sw: 800, sh: 500, width: 800, height: 500 });
  });
});
