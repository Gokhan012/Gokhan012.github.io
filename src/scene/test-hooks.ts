import type { BoardAction, DriveKey, FetchItem, SceneApi, Stop } from "./contract";

/** The screenshot tests stop the clock with `__still` and then draw frame by frame through these. */
interface TestWindow {
  __still?: number;
  __frame?: (now: number) => void;
  __go?: (stop: Stop) => void;
  /** The same row of random numbers for the face in every run. */
  __faceRandom?: () => number;
  __gl?: {
    fine(): number;
    busy(): boolean;
    face(open: boolean): void;
    pc(open: boolean): void;
    aux(view: number): void;
    ask(question: number): void;
    fetch(item?: FetchItem): void;
    board(action: BoardAction): void;
    press(key: DriveKey, pressed: boolean): void;
    plainShadows(plain: boolean, wide?: boolean): void;
    still(settled: boolean, shadows: boolean, detail?: number): void;
  };
}

export const testRandom = () => (window as TestWindow).__faceRandom;

/** Runs `frame` once per animation frame, or on demand in a screenshot test. Returns a stop function. */
export function runFrames(frame: (now: number) => void): () => void {
  const page = window as TestWindow;
  if (page.__still) {
    page.__frame = frame;
    return () => {
      delete page.__frame;
    };
  }
  let id = 0;
  const loop = (now: number) => {
    id = requestAnimationFrame(loop);
    frame(now);
  };
  id = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(id);
  };
}

export function exposeScene(scene: SceneApi, go?: (stop: Stop) => void) {
  const page = window as TestWindow;
  if (!page.__still) return;
  const toggle = (view: "face" | "laptop", open: boolean) => {
    if (open) scene.openCloseView(view);
    else scene.closeCloseView();
  };
  page.__go = go;
  page.__gl = {
    fine: () => scene.state().refined,
    busy: () => scene.state().busy,
    face: (open) => {
      toggle("face", open);
    },
    pc: (open) => {
      toggle("laptop", open);
    },
    aux: (view) => {
      if (view === 0) scene.closeCloseView();
      else scene.openCloseView(view === 4 ? "drive" : "speaker");
    },
    ask: (question) => {
      scene.ask(question);
    },
    fetch: (item) => {
      scene.fetch(item);
    },
    board: (action) => {
      scene.board(action);
    },
    plainShadows: (plain, wide) => {
      scene.plainShadows(plain, wide);
    },
    still: (settled, shadows, detail) => {
      scene.drawStill(settled, shadows, detail);
    },
    press: (key, pressed) => {
      scene.drive(key, pressed);
    },
  };
}
