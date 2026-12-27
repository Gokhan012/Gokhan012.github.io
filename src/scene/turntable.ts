import type { Motion } from "./contract";
import { clamp, ease, mix, PI, wrapAngle } from "./math";

/** The visitor turns the model with a finger, the mouse or the arrow keys. */
export class Turntable {
  angle = 0;
  /** A finger is on the model. */
  held = false;
  /** The visitor has turned something, so all labels may show. */
  turned = false;
  /** The scene is on its way to another stop. */
  moving = false;
  private speed = 0;
  private goal: number | undefined;
  private from = 0;
  private last = 0;
  /** One small swing at the start shows that the board can be turned. */
  private swing: "ready" | "off" | { start: number } = "ready";
  private swung = false;
  private readonly calm: boolean;

  constructor(calm: boolean) {
    this.calm = calm;
  }

  get turning() {
    return Math.abs(this.speed) > 0.00002;
  }
  get busy() {
    return this.held || this.goal !== undefined || this.turning || typeof this.swing === "object";
  }

  grab() {
    this.held = true;
    this.speed = 0;
    this.swing = "off";
  }

  drag(angle: number, elapsed: number) {
    this.turned = true;
    this.angle += angle;
    this.speed = mix(this.speed, angle / elapsed, 0.5);
  }

  release(stopped: boolean) {
    this.held = false;
    if (stopped) this.speed = 0;
  }

  turnBy(angle: number) {
    this.turned = true;
    this.swing = "ready";
    this.speed = 0;
    this.goal = this.angle + angle;
  }

  /** A close view opens: stop all turning. */
  stop() {
    this.angle = wrapAngle(this.angle);
    this.speed = 0;
    this.goal = undefined;
  }

  /** Turns to the front while a close view opens. */
  face(angle: number) {
    this.angle = angle;
    this.swing = "off";
  }

  /** Returns true when the model has to be drawn again. */
  tick({ from, to, progress }: Motion, now: number): boolean {
    const elapsed = Math.min(50, now - this.last);
    this.last = now;
    const moving = from !== to && progress < 1;
    let changed = false;
    if (moving) {
      if (!this.moving) {
        this.stop();
        this.from = this.angle;
        this.swing = "ready";
      }
      this.angle = this.from * (1 - ease(clamp(progress / 0.7)));
    } else {
      if (this.moving) {
        this.angle = 0;
        this.swing = "ready";
        changed = true;
      }
      if (this.goal !== undefined) {
        this.angle = mix(this.angle, this.goal, this.calm ? 1 : 0.14);
        changed = true;
        if (Math.abs(this.goal - this.angle) < 0.004) {
          this.angle = this.goal;
          this.goal = undefined;
        }
      } else if (!this.held && this.turning) {
        this.angle += this.speed * elapsed;
        this.speed *= this.calm ? 0 : Math.pow(0.9965, elapsed);
        changed = true;
      }
      if (to === 0 && this.swingOn(now)) changed = true;
    }
    this.moving = moving;
    return changed;
  }

  private swingOn(now: number) {
    if (this.turned || this.calm || this.held || this.swung) return false;
    if (this.swing === "ready") this.swing = { start: now };
    if (this.swing === "off") return false;
    const share = (now - this.swing.start - 700) / 2600;
    if (share <= 0) return false;
    if (share < 1) this.angle = Math.sin(share * 2 * PI) * 0.42 * (1 - share * 0.3);
    else {
      this.angle = 0;
      this.swing = "off";
      this.swung = true;
    }
    return true;
  }
}
