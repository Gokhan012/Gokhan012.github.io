// The robot's face as the page and the 3D scene use it. Only the conductor changes this file.

export type FaceState = "waiting" | "searching" | "found" | "sleeping";
export type FaceItem = "can" | "apple" | "cup";
export type FaceAct =
  | "greet"
  | "dance"
  | "disco"
  | "coffee"
  | "juggle"
  | "heart"
  | "bubblegum"
  | "butterfly"
  | "clap"
  | "robotDance"
  | "snowflake"
  | "yawn";

export interface FaceOptions {
  /** Numbers from 0 to 1. The comparison with legacy gives both engines the same row of numbers. */
  random?: (() => number) | undefined;
  reducedMotion?: boolean;
}

/** Draws the face into one canvas. It has no loop of its own: the caller calls `step` and `draw`. */
export interface FaceEngine {
  /** Reads the size of the canvas again and draws. The canvas gets at most 1.5 device pixels per CSS pixel. */
  resize(): void;
  show(state: FaceState): void;
  /** The item the face thinks of while it shows "found". */
  hold(item: FaceItem): void;
  act(name: FaceAct): void;
  /** Ends an act at once. */
  stopAct(): void;
  /** Somebody is here: no boredom, no sleep for a while. */
  wake(): void;
  /** Where to look, -1 to 1 in both directions. */
  look(x: number, y: number): void;
  lookFree(): void;
  /** A tap at this place, -1 to 1. */
  touch(x: number, y: number): void;
  /** A finger strokes the face; `distance` in the same units as `touch`. */
  stroke(distance: number): void;
  /** Frames per second that are enough now. */
  readonly frameRate: number;
  step(seconds: number): void;
  draw(): void;
  dispose(): void;
}
