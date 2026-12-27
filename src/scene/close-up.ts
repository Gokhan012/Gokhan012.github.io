import type { CloseView, Stop } from "./contract";
import { clamp, ease } from "./math";
import type { CameraRig } from "./rig";
import type { Turntable } from "./turntable";
import { stopOf } from "./views";

const ZOOM_MS = 560;

type Openable = Exclude<CloseView, "phone">;

interface Hooks {
  /** The phone opens and closes itself, with the app it shows. */
  phoneOpen(): boolean;
  closePhone(): void;
  onChange(view: Openable, open: boolean): void;
}

/** Which close view is open and how far the camera has gone into it. */
export class CloseUp {
  current: Openable | undefined;
  /** Asked for while the scene was still on its way there. */
  private wish: Openable | undefined;
  private linear = 0;
  private startAngle = 0;
  private stop: Stop = 0;
  private readonly rig: CameraRig;
  private readonly table: Turntable;
  private readonly hooks: Hooks;
  private readonly calm: boolean;

  constructor(rig: CameraRig, table: Turntable, calm: boolean, hooks: Hooks) {
    this.rig = rig;
    this.table = table;
    this.calm = calm;
    this.hooks = hooks;
  }

  /** The close view that is open now, the phone included. */
  get view(): CloseView | null {
    return this.hooks.phoneOpen() ? "phone" : (this.current ?? null);
  }
  get zooming() {
    return this.linear > 0 && this.linear < 1;
  }
  get away() {
    return this.linear === 0;
  }

  open(view: Openable) {
    if (stopOf[view] !== this.stop) return;
    if (this.table.moving) this.wish = view;
    else if (this.current !== view) {
      this.close();
      this.current = view;
      this.hooks.onChange(view, true);
    }
  }

  close() {
    this.wish = undefined;
    const { current } = this;
    if (!current) return;
    this.current = undefined;
    this.hooks.onChange(current, false);
  }

  /** `stop` is where the scene is or is going. Returns true when the camera moved. */
  tick(elapsed: number, stop: Stop): boolean {
    this.stop = stop;
    const { hooks, rig, table } = this;
    if (this.current && stopOf[this.current] !== stop) this.close();
    if (this.wish) {
      if (stopOf[this.wish] !== stop) this.wish = undefined;
      else if (!table.moving) {
        const { wish } = this;
        this.wish = undefined;
        this.open(wish);
      }
    }
    const goal = this.current ?? (stop === 1 && hooks.phoneOpen() ? "phone" : undefined);
    if (goal && this.linear === 0) rig.zoom.view = goal;
    // The camera first leaves one close view before it enters another.
    const entering = goal !== undefined && goal === rig.zoom.view;
    if (entering && this.linear === 0) {
      table.stop();
      this.startAngle = table.angle;
    }
    if (stop !== 1 && hooks.phoneOpen()) hooks.closePhone();
    const target = entering ? 1 : 0;
    if (this.linear === target) return false;
    this.linear = this.calm ? target : clamp(this.linear + ((entering ? 1 : -1) * elapsed) / ZOOM_MS);
    rig.zoom.share = ease(this.linear);
    if (entering) table.face(this.startAngle * (1 - rig.zoom.share));
    return true;
  }
}
