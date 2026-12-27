export const PI = Math.PI;
export const HALF_PI = Math.PI / 2;

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** Soft start and end, used by everything that moves in the scene. */
export const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
/** A flatter curve for the room pictures. */
export const glide = (t: number) => 0.5 * (ease(t) + 0.5 - 0.5 * Math.cos(Math.PI * t));
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** The eased part of `t` between `start` and `end`. */
export const span = (t: number, start: number, end: number) => ease(clamp((t - start) / (end - start)));

/** Radical inverse: evenly spread points for the refined image. */
export function halton(index: number, base: number) {
  let share = 1;
  let result = 0;
  while (index) {
    share /= base;
    result += share * (index % base);
    index = (index / base) | 0;
  }
  return result;
}

/** The same angle between -PI and PI. */
export const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
