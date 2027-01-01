/** Steps an index by `delta` with wrap-around across `[0, count - 1]`. */
export function stepIndex(current: number, delta: number, count: number): number {
  if (count <= 0) return -1;
  return (((current + delta) % count) + count) % count;
}

/** Maps a Lightbox navigation key to the next index, or `null` if the key is unrelated. */
export function keyToIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  if (key === "ArrowLeft") return stepIndex(current, -1, count);
  if (key === "ArrowRight") return stepIndex(current, 1, count);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

export type SwipeDirection = -1 | 0 | 1;

export interface SwipeTracker {
  down(pointerId: number, x: number, y: number): void;
  move(pointerId: number, x: number, y: number): void;
  up(pointerId: number, x: number, y: number): SwipeDirection;
  cancel(pointerId: number): void;
  reset(): void;
}

/**
 * Returns true when the visual viewport is zoomed in above 1x.
 * Uses a small epsilon so sub-pixel browser rounding at 1.0 does not disable swiping.
 */
export function isViewportZoomed(scale: number | undefined): boolean {
  return scale !== undefined && scale > 1.01;
}

/**
 * While zoomed in, allow single-finger panning in all directions plus pinch-zoom;
 * at 1x scale, restrict touch-action to pinch-zoom so horizontal swipes step cleanly.
 */
export function lightboxTouchAction(zoomed: boolean): "pan-x pan-y pinch-zoom" | "pinch-zoom" {
  return zoomed ? "pan-x pan-y pinch-zoom" : "pinch-zoom";
}

/**
 * Pure single-finger horizontal swipe tracker.
 * Any second active finger (e.g. pinch-zoom) or active viewport zoom aborts the gesture until all fingers lift.
 */
export function createSwipeTracker(thresholdPx = 48, isZoomed: () => boolean = () => false): SwipeTracker {
  const active = new Set<number>();
  let ownerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let aborted = false;

  const reset = () => {
    active.clear();
    ownerId = null;
    aborted = false;
  };

  return {
    down(pointerId, x, y) {
      active.add(pointerId);
      if (isZoomed()) {
        aborted = true;
        return;
      }
      if (active.size === 1) {
        ownerId = pointerId;
        startX = x;
        startY = y;
        aborted = false;
      } else {
        // Second finger touched down: abort swipe so pinch-zoom or accidental touch never swipes.
        aborted = true;
      }
    },

    move(pointerId, x, y) {
      if (aborted || pointerId !== ownerId) return;
      if (isZoomed()) {
        aborted = true;
        return;
      }
      const dx = Math.abs(x - startX);
      const dy = Math.abs(y - startY);
      if (dy > 16 && dy > dx * 1.2) aborted = true;
    },

    up(pointerId, x, y): SwipeDirection {
      active.delete(pointerId);
      let result: SwipeDirection = 0;
      if (!aborted && !isZoomed() && pointerId === ownerId) {
        const dx = x - startX;
        const dy = y - startY;
        if (Math.abs(dx) >= thresholdPx && Math.abs(dx) > Math.abs(dy) * 1.2) {
          result = dx < 0 ? 1 : -1;
        }
      }
      if (active.size === 0) {
        ownerId = null;
        aborted = false;
      } else {
        aborted = true;
      }
      return result;
    },

    cancel(pointerId) {
      active.delete(pointerId);
      aborted = true;
      if (active.size === 0) {
        ownerId = null;
        aborted = false;
      }
    },

    reset,
  };
}
