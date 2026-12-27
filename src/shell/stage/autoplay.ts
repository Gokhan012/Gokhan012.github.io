const WAIT_MS = 7500;
/** A visitor who scrolls or taps gets this much more time. */
const TOUCH_EXTRA_MS = 4500;

/** Decides when the first screen goes on to the next stop by itself. */
export class Autoplay {
  private since = 0;
  private rested = 0;

  /** The stop has changed: start counting at `now`. */
  restart(now: number) {
    this.since = now;
    this.rested = 0;
  }

  /** The visitor is doing something. */
  touched(now: number) {
    this.restart(now + TOUCH_EXTRA_MS);
  }

  /** `idle`: nothing else is going on. Returns true when it is time to go on. */
  step(now: number, idle: boolean): boolean {
    if (!idle) {
      this.rested = 0;
      this.since = Math.max(this.since, now);
    } else if (now > this.since) this.rested = now - this.since;
    return idle && this.rested >= WAIT_MS;
  }

  /** Elapsed share of the waiting time, 0-1. */
  get share() {
    return Math.min(1, this.rested / WAIT_MS);
  }
}
