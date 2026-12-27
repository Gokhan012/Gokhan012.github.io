import type { FaceEngine, FaceOptions } from "./contract";

/** Task 1.4a replaces this with the port of legacy/robot-yuzu.js. */
export function createFace(canvas: HTMLCanvasElement, options: FaceOptions = {}): FaceEngine {
  throw new Error(`The face engine is not ported yet (${canvas.id}, ${String(options.reducedMotion)})`);
}
