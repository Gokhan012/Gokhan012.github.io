import type { FaceAct, FaceEngine, FaceItem } from "../face/contract";
import type { FaceScreen, FetchItem, Motion } from "./contract";
import { testRandom } from "./test-hooks";

type ShowStep = readonly [seconds: number, FaceAct | "=found" | "=searching" | "=sleeping"];

/** The animations shown one after the other while the face is close. Their names are in the page texts, in this order. */
const SHOW: readonly ShowStep[] = [
  [4, "greet"],
  [7, "disco"],
  [5.6, "coffee"],
  [3.6, "=found"],
  [6.6, "juggle"],
  [3.8, "heart"],
  [6, "bubblegum"],
  [4, "=searching"],
  [7.4, "butterfly"],
  [3.6, "clap"],
  [6.8, "robotDance"],
  [6, "snowflake"],
  [2.8, "yawn"],
  [4, "=sleeping"],
];
export const SHOW_LENGTH = SHOW.length;

const DRAWN_ITEM: Record<FetchItem, FaceItem> = { can: "can", elma: "apple", bardak: "cup" };

/** Loads the drawing engine, which is not part of the first download. */
export async function loadFace(canvas: HTMLCanvasElement, reducedMotion: boolean): Promise<RobotFace> {
  const { createFace } = await import("../face/engine");
  return new RobotFace(canvas, createFace(canvas, { reducedMotion, random: testRandom() }));
}

/** The robot's face: one canvas, seen on the robot, on the laptop and in the page. */
export class RobotFace implements FaceScreen {
  readonly canvas: HTMLCanvasElement;
  readonly engine: FaceEngine;
  frame = 0;
  private last = 0;
  private act = 0;
  private actEnd = 0;

  constructor(canvas: HTMLCanvasElement, engine: FaceEngine) {
    this.canvas = canvas;
    this.engine = engine;
  }

  /** Moves and draws the face, but only while somebody can see it: in the page or on the robot. */
  step(now: number, { from, to, progress }: Motion, seenInPage: boolean, stageSeen = true) {
    const moving = progress < 1 && from !== to;
    const onRobot = stageSeen && (to === 2 || (from === 2 && progress < 1));
    const turnedAway = moving && (to === 2 ? progress < 0.78 : progress > 0.55);
    if (!seenInPage && (!onRobot || turnedAway)) {
      this.last = now;
      return;
    }
    const elapsed = now - this.last;
    if (elapsed < 1000 / Math.min(this.engine.frameRate, moving ? 24 : 99) - 3) return;
    this.last = now;
    const seconds = Math.min(0.1, elapsed / 1000);
    const steps = Math.ceil(seconds / 0.034);
    for (let i = 0; i < steps; i++) this.engine.step(seconds / steps);
    this.engine.draw();
    this.frame++;
  }

  /** Plays animation `index` of the show and returns its number. */
  play(index: number, now: number): number {
    this.act = (index + SHOW.length) % SHOW.length;
    const [seconds, step] = SHOW[this.act] ?? [4, "greet"];
    this.actEnd = now + seconds * 1000 + 250;
    if (step === "=found") this.found("can");
    else if (step === "=searching") this.search();
    else if (step === "=sleeping") {
      this.engine.stopAct();
      this.engine.show("sleeping");
    } else {
      this.calm();
      this.engine.act(step);
    }
    return this.act;
  }

  playNext(now: number, direction: 1 | -1 = 1): number {
    return this.play(this.act + direction, now);
  }

  showEnded(now: number) {
    return now > this.actEnd;
  }

  calm() {
    this.engine.stopAct();
    this.engine.show("waiting");
    this.engine.wake();
  }

  found(item: FetchItem, restart = true) {
    if (restart) this.engine.stopAct();
    this.engine.hold(DRAWN_ITEM[item]);
    this.engine.show("found");
  }

  search() {
    this.engine.stopAct();
    this.engine.show("searching");
  }

  clap() {
    this.engine.act("clap");
  }

  dance() {
    this.engine.show("waiting");
    this.engine.wake();
    this.engine.act("dance");
  }
}
