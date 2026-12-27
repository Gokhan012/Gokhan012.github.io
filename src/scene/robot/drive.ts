import { Matrix4 } from "three";

import type { DriveEvent, DriveKey, FetchItem, ItemState } from "../contract";
import { clamp, ease, mix, PI, wrapAngle } from "../math";
import type { MovingGroup } from "../parts";
import { ARM_HOME, solveArm, type ArmPose } from "./arm";
import { createItems, fetchSteps, ROW_X, type ArmStep, type Item } from "./items";

/** Drives to `z` in the middle lane and turns straight; there it fetches an item, stays or puts the items back. */
interface Go {
  kind: "go";
  z: number;
  then: Item | "stay" | "restock";
}
interface Fetch {
  kind: "fetch";
  item: Item;
  steps: ArmStep[];
  step: number;
  share: number;
  from: ArmPose;
}
/** The items go back to the floor. */
interface Restock {
  kind: "restock";
  time: number;
}

/** Half of the track and the wheel radius. */
const TRACK = 129;
const WHEEL = 65;
const WHEELS = [0, 1, 2, 3] as const;
const VIEW_RANGE = 430;
const VIEW_ANGLE = 0.56;
const EYE_Z = 150;

const newJoints = () => {
  const names: MovingGroup[] = ["T", "1", "2", "3", "4", "5", "w0", "w1", "w2", "w3", "can", "elma", "bardak"];
  return Object.fromEntries(names.map((name) => [name, new Matrix4()])) as Record<MovingGroup, Matrix4>;
};

/** How far a point lies outside the free floor of the room, whose walls are not parallel to the axes. */
function outside(x: number, z: number) {
  const a = x * 0.825 - z * 0.565;
  const b = x * 0.565 + z * 0.825;
  return Math.max(0, a - 62, -105 - a) + Math.max(0, b - 125, -190 - b);
}

const scratch = new Matrix4();

/** Drives the robot: by hand with the arrow keys, or by itself to fetch things. It knows nothing about meshes. */
export class RobotDrive {
  readonly items = createItems();
  /** Place of the robot in the room. */
  readonly place = new Matrix4();
  /** How far each moving group has moved from its place at home, seen from the robot. */
  readonly joints = newJoints();
  /** False while everything stands exactly as built. */
  moved = false;
  private readonly fromRoom = new Matrix4();
  private x = 0;
  private z = 0;
  private heading = 0;
  private speed = 0;
  private turnSpeed = 0;
  private rollLeft = 0;
  private rollRight = 0;
  /** Milliseconds the robot still waits after a bump. */
  private pause = 0;
  /** Size of the items on the floor while they come back. */
  private itemSize = 1;
  private job: Go | Fetch | Restock | undefined;
  private queue: FetchItem[] = [];
  private readonly arm: ArmPose = [...ARM_HOME];
  private readonly keys: Record<DriveKey, boolean> = { forward: false, back: false, left: false, right: false };
  private readonly tell: (event: DriveEvent) => void;

  constructor(tell: (event: DriveEvent) => void) {
    this.tell = tell;
  }

  get working() {
    return this.job !== undefined;
  }

  /** 0-1, for the motor sound. */
  get effort() {
    if (this.job) return this.job.kind === "go" ? 0.6 : 0.25;
    return Math.min(1, Math.abs(this.speed) / 0.27 + Math.abs(this.turnSpeed) / 0.004);
  }

  press(key: DriveKey, pressed: boolean) {
    this.keys[key] = pressed;
  }

  releaseKeys() {
    for (const key of Object.keys(this.keys) as DriveKey[]) this.keys[key] = false;
  }

  itemStates(): Record<FetchItem, ItemState> {
    const { can, elma, bardak } = this.items;
    return { can: can.state, elma: elma.state, bardak: bardak.state };
  }

  private itemsLeft(): FetchItem[] {
    return Object.values(this.items)
      .filter((item) => item.state === "floor")
      .map((item) => item.name);
  }

  /** The visitor takes over: a robot on its way home stops. */
  takeOver() {
    if (this.goingHome()) this.job = undefined;
  }

  /** The visitor leaves: the robot drives home by itself. */
  goHome() {
    this.releaseKeys();
    if (!this.job && this.moved) this.job = { kind: "go", z: 0, then: "stay" };
  }

  private goingHome() {
    return this.job?.kind === "go" && this.job.then === "stay";
  }

  /** Fetches one item or all of them; when none is left it puts them back on the floor. */
  fetch(name?: FetchItem) {
    if (this.job && !this.goingHome()) return;
    this.releaseKeys();
    this.speed = this.turnSpeed = 0;
    const left = this.itemsLeft();
    if (!left.length) {
      this.job = { kind: "go", z: 0, then: "restock" };
      this.tell({ type: "returning" });
      return;
    }
    this.queue = name ? left.filter((item) => item === name) : left;
    this.nextItem();
  }

  private nextItem() {
    const name = this.queue.shift();
    if (!name) return false;
    const item = this.items[name];
    this.job = { kind: "go", z: item.z - 96, then: item };
    this.tell({ type: "approaching", item: name });
    return true;
  }

  /** Puts everything back as built. */
  reset() {
    this.x = this.z = this.heading = this.speed = this.turnSpeed = this.rollLeft = this.rollRight = this.pause = 0;
    this.itemSize = 1;
    this.job = undefined;
    this.queue = [];
    for (const item of Object.values(this.items)) item.state = "floor";
    this.setArm(ARM_HOME);
    this.pose();
    this.moved = false;
  }

  private setArm(pose: Readonly<ArmPose>) {
    for (const [i, value] of pose.entries()) this.arm[i] = value;
  }

  /** Writes the turn of wheel `index`, with extra way for the entrance and the exit. */
  wheel(out: Matrix4, index: number, way = 0) {
    const x = index % 2 ? -TRACK : TRACK;
    const z = index < 2 ? 108 : -122;
    out
      .makeRotationX((index % 2 ? this.rollRight : this.rollLeft) + way / WHEEL)
      .premultiply(scratch.makeTranslation(x, WHEEL, z))
      .multiply(scratch.makeTranslation(-x, -WHEEL, -z));
    return out;
  }

  /** Writes where an item is, seen from the robot. */
  private placeItem(item: Item) {
    const out = this.joints[item.name];
    if (item.state === "held") out.multiplyMatrices(this.joints["4"], item.inHand);
    else out.copy(item.state === "floor" ? this.fromRoom : item.onRobot);
    if (this.itemSize >= 1) return;
    out
      .multiply(scratch.makeTranslation(ROW_X, 0, item.z))
      .multiply(scratch.makeScale(this.itemSize, this.itemSize, this.itemSize))
      .multiply(scratch.makeTranslation(-ROW_X, 0, -item.z));
  }

  private pose() {
    this.place.makeRotationY(this.heading).setPosition(this.x, 0, this.z);
    this.fromRoom.copy(this.place).invert();
    solveArm(this.arm, this.joints);
    for (const i of WHEELS) this.wheel(this.joints[`w${i}`], i);
    for (const item of Object.values(this.items)) this.placeItem(item);
    this.moved = true;
  }

  private roll(way: number, turn: number) {
    this.rollLeft += (way - turn * TRACK) / WHEEL;
    this.rollRight += (way + turn * TRACK) / WHEEL;
  }

  /** Returns true when something moved. */
  tick(elapsed: number): boolean {
    const { job } = this;
    let changed = true;
    if (!job) changed = this.driveByHand(elapsed);
    else if (job.kind === "go") this.driveTo(job, elapsed);
    else if (job.kind === "fetch") this.moveArm(job, elapsed);
    else this.restock(job, elapsed);
    if (changed) this.pose();
    return changed;
  }

  private restock(job: Restock, elapsed: number) {
    job.time += elapsed;
    if (job.time < 220) {
      this.itemSize = Math.max(0.001, 1 - job.time / 220);
      return;
    }
    for (const item of Object.values(this.items)) item.state = "floor";
    this.itemSize = Math.min(1, 0.001 + (job.time - 220) / 260);
    if (this.itemSize < 1) return;
    this.job = undefined;
    this.tell({ type: "ready" });
  }

  private driveTo(job: Go, elapsed: number) {
    const distance = Math.hypot(this.x, this.z - job.z);
    let turn: number;
    let way = 0;
    if (distance > 2.5) {
      const direction = Math.atan2(-this.x, job.z - this.z);
      const ahead = Math.abs(wrapAngle(direction - this.heading)) <= PI / 2;
      turn = wrapAngle((ahead ? direction : direction + PI) - this.heading);
      if (Math.abs(turn) < 0.05) {
        way = Math.min(distance, elapsed * 0.24) * (ahead ? 1 : -1);
        this.x += Math.sin(this.heading) * way;
        this.z += Math.cos(this.heading) * way;
      }
    } else {
      this.x = 0;
      this.z = job.z;
      turn = wrapAngle(-this.heading);
      if (Math.abs(turn) < 0.004) {
        this.heading = 0;
        this.arrive(job);
      }
    }
    turn = clamp(turn, -elapsed * 0.0021, elapsed * 0.0021);
    this.heading += turn;
    this.roll(way, turn);
  }

  private arrive(job: Go) {
    if (job.then === "restock") this.job = { kind: "restock", time: 0 };
    else if (job.then === "stay") this.job = undefined;
    else {
      const item = job.then;
      this.job = { kind: "fetch", item, steps: fetchSteps(item), step: 0, share: 0, from: [...this.arm] };
    }
  }

  private moveArm(job: Fetch, elapsed: number) {
    const { item, from } = job;
    const step = job.steps[job.step];
    if (!step) return;
    job.share += elapsed / step.duration;
    const share = ease(clamp(job.share));
    for (const [i, value] of step.pose.entries()) this.arm[i] = mix(from[i] ?? value, value, share);
    if (item.state === "falling") {
      item.fallen = Math.min(1, item.fallen + elapsed / 230);
      const { fallen } = item;
      item.onRobot.makeTranslation(item.drift * fallen, -item.fall * fallen * fallen, 0).multiply(item.letGo);
      if (fallen >= 1) item.state = "basket";
    }
    if (job.share < 1) return;
    if (step.then === "grab") {
      solveArm(this.arm, this.joints);
      item.inHand.copy(this.joints["4"]).invert().multiply(this.fromRoom);
      item.state = "held";
      this.tell({ type: "grabbed", item: item.name });
    } else if (step.then === "release") {
      solveArm(this.arm, this.joints);
      item.letGo.multiplyMatrices(this.joints["4"], item.inHand);
      item.onRobot.copy(item.letGo);
      item.state = "falling";
      item.fallen = 0;
    }
    if (step.then === "finish") {
      this.job = undefined;
      if (!this.nextItem()) this.tell({ type: "done" });
    } else {
      job.step++;
      job.share = 0;
      job.from = [...this.arm];
    }
  }

  private driveByHand(elapsed: number): boolean {
    const { keys } = this;
    this.pause = Math.max(0, this.pause - elapsed);
    const free = this.pause === 0;
    const speed = free ? (Number(keys.forward) - Number(keys.back)) * 0.27 : 0;
    const turnSpeed = free ? (Number(keys.left) - Number(keys.right)) * 0.0019 : 0;
    this.speed = mix(this.speed, speed, 1 - Math.exp(-elapsed / 110));
    this.turnSpeed = mix(this.turnSpeed, turnSpeed, 1 - Math.exp(-elapsed / 90));
    if (Math.abs(this.speed) < 0.002 && !speed) this.speed = 0;
    if (Math.abs(this.turnSpeed) < 0.00002 && !turnSpeed) this.turnSpeed = 0;
    if (!this.speed && !this.turnSpeed) return false;
    const way = this.speed * elapsed;
    const turn = this.turnSpeed * elapsed;
    const heading = wrapAngle(this.heading + turn);
    const x = this.x + Math.sin(heading) * way;
    const z = this.z + Math.cos(heading) * way;
    if (this.bumps(x, z, heading)) {
      this.speed = free ? -Math.sign(this.speed) * 0.2 : 0;
      this.turnSpeed = free ? -Math.sign(this.turnSpeed) * 0.0012 : 0;
      if (free) {
        this.pause = 420;
        this.tell({ type: "blocked" });
      }
    } else if (outside(x, z) > outside(this.x, this.z) + 1e-6) this.speed = this.turnSpeed = 0;
    else {
      this.x = x;
      this.z = z;
      this.heading = heading;
      this.roll(way, turn);
    }
    return true;
  }

  /** True when the robot would touch an item, or come closer to one it already touches. */
  private bumps(x: number, z: number, heading: number) {
    for (const item of Object.values(this.items)) {
      if (item.state !== "floor") continue;
      const next = this.seenFrom(item, x, z, heading);
      if (Math.abs(next.x) >= 194 || Math.abs(next.z) >= 222) continue;
      const now = this.seenFrom(item, this.x, this.z, this.heading);
      const touches = Math.abs(now.x) < 194 && Math.abs(now.z) < 222;
      if (!touches || Math.hypot(next.x, next.z) < Math.hypot(now.x, now.z)) return true;
    }
    return false;
  }

  private seenFrom(item: Item, x: number, z: number, heading: number) {
    const dx = ROW_X - x;
    const dz = item.z - z;
    const cos = Math.cos(heading);
    const sin = Math.sin(heading);
    return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
  }

  /** The nearest item in the field of view of the phone camera. */
  look(): { item: FetchItem; distanceCm: number } | undefined {
    let nearest = VIEW_RANGE;
    let found: FetchItem | undefined;
    for (const item of Object.values(this.items)) {
      if (item.state !== "floor") continue;
      const seen = this.seenFrom(item, this.x, this.z, this.heading);
      const ahead = seen.z - EYE_Z;
      const distance = Math.hypot(seen.x, ahead);
      if (ahead > 0 && distance < nearest && Math.abs(Math.atan2(seen.x, ahead)) < VIEW_ANGLE) {
        nearest = distance;
        found = item.name;
      }
    }
    return found && { item: found, distanceCm: Math.round(nearest / 10) };
  }

  /** Writes where an item is in the room while the robot drives away and stands at `robot`. */
  carried(out: Matrix4, name: FetchItem, robot: Matrix4) {
    const item = this.items[name];
    if (item.state === "floor") return out.identity();
    if (item.state === "held") return out.copy(robot).multiply(this.joints["4"]).multiply(item.inHand);
    return out.multiplyMatrices(robot, item.onRobot);
  }

  /** Writes the way from the place at home, `share` 0-1, plus the entrance or exit way. */
  leaving(out: Matrix4, share: number, x: number, z: number, heading: number) {
    return out.makeRotationY(this.heading * share + heading).setPosition(this.x * share + x, 0, this.z * share + z);
  }
}
