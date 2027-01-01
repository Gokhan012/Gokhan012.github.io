import { mix } from "./math";

/** Lowest and highest size of the moving picture; coarse screens need more. */
const RANGE = { coarse: { low: 0.72, high: 0.95 }, fine: { low: 0.5, high: 0.8 } };

/** No moving picture is ever larger than this share of the full one. */
export const LARGEST = (ratio: number) => (ratio < 1.5 ? RANGE.coarse : RANGE.fine).high;

const PAUSE_MS = 400;

/** Watches how long the frames take and chooses the size of the moving picture. */
export class Quality {
  /** Share of the full size, 0-1. */
  resolution = 0.75;
  /** The device is too slow even for the smallest picture: give up the mirror, but only at rest. */
  tooSlow = false;
  private average = 0;
  private level = 0.5;
  /** For measurements. */
  fixed: number | undefined;
  private row = 0;
  private last = 0;
  private longFrames = 0;

  /** How carefully the shadows of the moving picture are drawn, 0-1. All steps look alike. */
  get detail() {
    return this.fixed ?? this.level;
  }

  rest() {
    this.row = 0;
  }

  /** `ratio`: device pixels per CSS pixel. */
  frame(now: number, ratio: number, mirroring: boolean) {
    const gap = now - this.last;
    this.last = now;
    // One very long gap is a pause; several in a row are a very slow device.
    this.longFrames = gap >= PAUSE_MS ? this.longFrames + 1 : 0;
    if (this.row++ <= 3 || gap <= 0 || (gap >= PAUSE_MS && this.longFrames < 3)) return;
    const { low, high } = RANGE[ratio < 1.5 ? "coarse" : "fine"];
    this.average = mix(this.average, gap, 0.08);
    if (gap > 20.5) this.level = Math.max(0, this.level - (gap > 30 ? 0.12 : 0.06));
    else if (gap < 17.6) this.level = Math.min(1, this.level + 0.01);
    if (gap > 20.5) this.resolution = Math.max(low, this.resolution - (gap > 30 ? 0.08 : 0.04));
    else if (gap < 17.6) this.resolution = Math.min(high, this.resolution + 0.003);
    if (this.average > 27 && this.resolution <= low + 0.02 && this.row > 24 && mirroring) this.tooSlow = true;
  }

  mirrorGone() {
    this.tooSlow = false;
    this.average = 16;
    this.row = 0;
  }
}
