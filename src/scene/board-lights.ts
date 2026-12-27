import { Vector3 } from "three";

import type { BoardAction } from "./contract";
import type { Decals } from "./decals";
import type { Piece } from "./pieces";
import type { LivePlate } from "./plates";

const HALO = new Vector3(9, 9, 1);
const place = new Vector3();
const lift = new Vector3();

/** The three lights of the board: power, data and program. */
export class BoardLights {
  locked = true;
  private action: BoardAction | undefined;
  private seconds = 0;
  private readonly levels: [power: number, data: number, program: number] = [0.55, 0, 0];
  private readonly shown = [-1, -1, -1];
  private readonly lamps: readonly Piece[];
  private readonly decals: Decals;
  private readonly body: LivePlate;

  constructor(lamps: readonly Piece[], decals: Decals, body: LivePlate) {
    this.lamps = lamps;
    this.decals = decals;
    this.body = body;
  }

  /** Starts what the visitor touched. The lock changes, or becomes `locked`. Returns its state. */
  start(action: BoardAction, locked = !this.locked): boolean {
    this.action = action;
    this.seconds = 0;
    if (action === "kilit") this.locked = locked;
    return this.locked;
  }

  /** Returns true when a light changed. */
  tick(elapsed: number): boolean {
    if (this.action) {
      this.seconds += elapsed / 1000;
      if (!this.play(this.action, this.seconds)) {
        this.action = undefined;
        this.set(0.55, 0, this.locked ? 0 : 0.9);
      }
    }
    let changed = false;
    for (const [i, level] of this.levels.entries()) {
      const rounded = Math.round(level * 100);
      if (this.shown[i] !== rounded) changed = true;
      this.shown[i] = rounded;
    }
    if (changed) this.show(true);
    return changed;
  }

  private set(power: number, data: number, program: number) {
    this.levels[0] = power;
    this.levels[1] = data;
    this.levels[2] = program;
  }

  /** Sets the lights for this moment; false when the action is over. */
  private play(action: BoardAction, s: number): boolean {
    if (action === "sifirla") {
      const blink = s < 0.35 ? 0 : s < 1.6 ? Math.floor(s * 7) % 2 : 0.55;
      this.set(s < 0.35 ? 0 : 0.8, blink, s < 1.6 ? 1 - blink : 0);
      return s <= 1.8;
    }
    if (action === "kilit") {
      this.levels[1] = s < 1.5 && Math.sin(s * 46) > 0 ? 1 : 0;
      this.levels[2] = s > 0.5 && !this.locked ? 1 : 0;
      return s <= 1.6;
    }
    const running = Math.floor(s * 8) % 3;
    this.set(running === 0 ? 1 : 0.05, running === 1 ? 1 : 0.05, running === 2 ? 1 : 0.05);
    return s <= 3.2;
  }

  show(on: boolean) {
    for (const [i, lamp] of this.lamps.entries()) {
      const level = this.levels[i] ?? 0;
      const halo = this.decals.halos[i];
      if (!halo) continue;
      lamp.mesh.material.emissive.copy(lamp.part.surface.color).multiplyScalar(on ? level * 1.6 : 0);
      halo.visible = on && level > 0.1;
      halo.material.opacity = level * 0.8;
      if (!halo.visible) continue;
      const turn = this.body.mesh.quaternion;
      place.setFromMatrixPosition(lamp.mesh.matrix).add(lift.set(0, 0, 1.1).applyQuaternion(turn));
      halo.matrix.compose(place, turn, HALO);
    }
  }
}
