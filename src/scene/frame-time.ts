const SMOOTH_MS = 50;
const LONGEST_MS = 500;

/**
 * Time between frames for everything that moves. After a single long frame the movement goes on where it was
 * instead of jumping. When every frame is long, the movement keeps to real time, or it would take minutes.
 */
export class FrameTime {
  private last = 0;
  private gap = 0;

  next(now: number): number {
    const before = this.gap;
    this.gap = Math.max(0, now - this.last);
    this.last = now;
    return Math.min(this.gap, Math.max(SMOOTH_MS, Math.min(before, LONGEST_MS)));
  }
}
