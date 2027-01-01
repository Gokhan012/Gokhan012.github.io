import { describe, expect, it } from "vitest";

import {
  createSwipeTracker,
  isViewportZoomed,
  keyToIndex,
  lightboxTouchAction,
  stepIndex,
} from "../../../src/components/gallery/swipe.ts";

describe("stepIndex and keyToIndex", () => {
  it("wraps around in both directions", () => {
    expect(stepIndex(0, 1, 5)).toBe(1);
    expect(stepIndex(4, 1, 5)).toBe(0);
    expect(stepIndex(0, -1, 5)).toBe(4);
    expect(stepIndex(2, -1, 5)).toBe(1);
    expect(stepIndex(0, 1, 0)).toBe(-1);
  });

  it("maps ArrowLeft, ArrowRight, Home, and End", () => {
    expect(keyToIndex("ArrowRight", 0, 4)).toBe(1);
    expect(keyToIndex("ArrowLeft", 0, 4)).toBe(3);
    expect(keyToIndex("Home", 2, 4)).toBe(0);
    expect(keyToIndex("End", 1, 4)).toBe(3);
    expect(keyToIndex("Enter", 1, 4)).toBeNull();
    expect(keyToIndex("Escape", 1, 4)).toBeNull();
  });
});

describe("createSwipeTracker", () => {
  it("detects single-finger left and right swipes", () => {
    const swipe = createSwipeTracker(48);

    // Swipe left -> next (+1)
    swipe.down(1, 200, 300);
    swipe.move(1, 140, 305);
    expect(swipe.up(1, 130, 308)).toBe(1);

    // Swipe right -> previous (-1)
    swipe.down(2, 100, 300);
    swipe.move(2, 170, 295);
    expect(swipe.up(2, 180, 298)).toBe(-1);
  });

  it("ignores short drags and vertical drags", () => {
    const swipe = createSwipeTracker(48);

    // Too short
    swipe.down(1, 200, 300);
    swipe.move(1, 175, 300);
    expect(swipe.up(1, 170, 300)).toBe(0);

    // Vertical scroll
    swipe.down(2, 200, 300);
    swipe.move(2, 205, 360);
    expect(swipe.up(2, 120, 380)).toBe(0);
  });

  it("aborts swipe when a second finger touches down (pinch-zoom safety)", () => {
    const swipe = createSwipeTracker(48);

    swipe.down(1, 200, 300);
    swipe.down(2, 260, 300); // second finger down
    swipe.move(1, 100, 300);
    expect(swipe.up(2, 260, 300)).toBe(0);
    expect(swipe.up(1, 100, 300)).toBe(0);

    // Next single-finger gesture works again cleanly
    swipe.down(3, 200, 300);
    expect(swipe.up(3, 120, 300)).toBe(1);
  });

  it("aborts swipe on pointercancel and recovers cleanly", () => {
    const swipe = createSwipeTracker(48);

    swipe.down(1, 200, 300);
    swipe.cancel(1);
    expect(swipe.up(1, 100, 300)).toBe(0);

    swipe.down(2, 100, 300);
    expect(swipe.up(2, 180, 300)).toBe(-1);
  });

  it("allows panning and never steps while visualViewport.scale > 1, restoring at scale 1", () => {
    expect(isViewportZoomed(undefined)).toBe(false);
    expect(isViewportZoomed(1)).toBe(false);
    expect(isViewportZoomed(1.005)).toBe(false);
    expect(isViewportZoomed(1.25)).toBe(true);
    expect(lightboxTouchAction(false)).toBe("pinch-zoom");
    expect(lightboxTouchAction(true)).toBe("pan-x pan-y pinch-zoom");

    let scale = 1.5;
    const swipe = createSwipeTracker(48, () => isViewportZoomed(scale));

    // Zoomed in: horizontal pan must NOT step
    swipe.down(1, 220, 300);
    swipe.move(1, 120, 300);
    expect(swipe.up(1, 100, 300)).toBe(0);

    // Zoomed back out to scale 1: single-finger swipe steps again
    scale = 1;
    swipe.down(2, 220, 300);
    swipe.move(2, 120, 300);
    expect(swipe.up(2, 100, 300)).toBe(1);
  });
});
