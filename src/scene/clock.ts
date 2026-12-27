import type { Motion, Stop } from "./contract";
import { FrameTime } from "./frame-time";

const NEIGHBOUR_MS = 3200;
const JUMP_MS = 2000;

const durationOf = (from: Stop, to: Stop) => (Math.abs(from - to) === 2 ? JUMP_MS : NEIGHBOUR_MS);

/** Moves the scene from stop to stop in its own time. Scrolling never drives it. */
export class SceneClock {
  readonly motion: Motion = { from: 0, to: 0, progress: 1 };
  private goal: Stop = 0;
  private readonly time = new FrameTime();

  get resting() {
    return this.motion.progress >= 1;
  }

  go(stop: Stop) {
    this.goal = stop;
  }

  step(now: number, reducedMotion: boolean) {
    const { motion } = this;
    const elapsed = this.time.next(now);
    if (this.goal !== motion.to) {
      if (motion.progress >= 1) {
        motion.from = motion.to;
        motion.to = this.goal;
        motion.progress = 0;
      } else if (this.goal === motion.from) {
        // Turned back on the way: play the same transition backwards from here.
        motion.from = motion.to;
        motion.to = this.goal;
        motion.progress = 1 - motion.progress;
      }
    }
    if (motion.progress >= 1) return;
    // A third stop was chosen on the way: hurry to the next stop first.
    const speed = this.goal === motion.to ? 1 : 2.5;
    const share = (elapsed / durationOf(motion.from, motion.to)) * speed;
    motion.progress = reducedMotion ? 1 : Math.min(1, motion.progress + share);
  }
}
