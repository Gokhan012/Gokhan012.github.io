import { useEffect } from "react";

import legacySource from "../../legacy/robot-yuzu.js?raw";
import type { FaceAct, FaceEngine, FaceItem, FaceState } from "../face/contract";
import { createFace } from "../face/engine";

/** One thing to do with both faces, then a number of frames. */
export interface FaceStep {
  show?: FaceState;
  hold?: FaceItem;
  act?: FaceAct;
  stopAct?: boolean;
  wake?: boolean;
  look?: [number, number];
  lookFree?: boolean;
  touch?: [number, number];
  stroke?: number;
  frames: number;
}

export interface FaceResult {
  frames: number;
  compared: number;
  /** The first frames that differ. */
  different: { step: number; frame: number; pixels: number; worst: number }[];
  /** Frames in which the wanted frame rate differs. */
  rates: number;
  error?: string;
}

interface Legacy {
  raf: number;
  nitelik: number;
  H: unknown;
  gozcu: ResizeObserver;
  olcu(): void;
  durum(name: string): void;
  nesne(name: string): void;
  huy(name: string): void;
  uyandir(): void;
  bak(x: number, y: number): void;
  birak(): void;
  dokun(x: number, y: number): void;
  oksa(distance: number): void;
  kareHedefi(): number;
  adim(seconds: number): void;
  ciz(): void;
}

const STATES: Record<FaceState, string> = {
  waiting: "bekliyor",
  searching: "ariyor",
  found: "buldu",
  sleeping: "uyku",
};
const ITEMS: Record<FaceItem, string> = { can: "kutu", apple: "elma", cup: "bardak" };
const ACTS: Record<FaceAct, string> = {
  greet: "tanidik",
  dance: "dans",
  disco: "dansDisko",
  coffee: "kahve",
  juggle: "jonglor",
  heart: "kalpYap",
  bubblegum: "sakiz",
  butterfly: "kelebek",
  clap: "alkis",
  robotDance: "dansRobot",
  snowflake: "kar",
  yawn: "esne",
};

/**
 * Legacy reads KB one line before it exists and throws when nobody has touched the face for 45 seconds.
 * Only this copy in memory is corrected; the port has to work without the error.
 */
const BROKEN = "Math.random()<.22*(KB.sikil??1)";
const source = legacySource.replace(BROKEN, "Math.random()<.22");
if (source === legacySource) throw new Error("The known fault in the legacy face was not found");

const stream = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function applyLegacy(face: Legacy, step: FaceStep) {
  if (step.stopAct) face.H = null;
  if (step.hold) face.nesne(ITEMS[step.hold]);
  if (step.show) face.durum(STATES[step.show]);
  if (step.wake) face.uyandir();
  if (step.act) face.huy(ACTS[step.act]);
  if (step.look) face.bak(...step.look);
  if (step.lookFree) face.birak();
  if (step.touch) face.dokun(...step.touch);
  if (step.stroke !== undefined) face.oksa(step.stroke);
}

function applyNew(face: FaceEngine, step: FaceStep) {
  if (step.stopAct) face.stopAct();
  if (step.hold) face.hold(step.hold);
  if (step.show) face.show(step.show);
  if (step.wake) face.wake();
  if (step.act) face.act(step.act);
  if (step.look) face.look(...step.look);
  if (step.lookFree) face.lookFree();
  if (step.touch) face.touch(...step.touch);
  if (step.stroke !== undefined) face.stroke(step.stroke);
}

const pixelsOf = (canvas: HTMLCanvasElement) =>
  canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data ?? new Uint8ClampedArray();

/** Plays the same steps on the legacy face and on the new one and compares every `every`-th frame exactly. */
function compare(steps: FaceStep[], seed: number, every: number): FaceResult {
  const result: FaceResult = { frames: 0, compared: 0, different: [], rates: 0 };
  const [left, right] = [...document.querySelectorAll<HTMLCanvasElement>("canvas")];
  if (!left || !right) return { ...result, error: "no canvas" };
  const pageRandom = Math.random;
  const oldRandom = stream(seed);
  const withOld = <T,>(run: () => T) => {
    Math.random = oldRandom;
    try {
      return run();
    } finally {
      Math.random = () => {
        throw new Error("The new face must use options.random");
      };
    }
  };
  try {
    new Function(source)();
    const Engine = (window as unknown as { RobotYuzu: new (canvas: HTMLCanvasElement) => Legacy }).RobotYuzu;
    const old = withOld(() => new Engine(left));
    cancelAnimationFrame(old.raf);
    old.gozcu.disconnect();
    withOld(() => {
      old.nitelik = 1.5;
      old.olcu();
      old.durum("bekliyor");
    });
    const face = createFace(right, {
      random: stream(seed),
      reducedMotion: matchMedia("(prefers-reduced-motion:reduce)").matches,
    });
    if (left.width !== right.width || left.height !== right.height) {
      return { ...result, error: `canvas size ${left.width}x${left.height} and ${right.width}x${right.height}` };
    }
    for (const [index, step] of steps.entries()) {
      withOld(() => {
        applyLegacy(old, step);
      });
      applyNew(face, step);
      for (let frame = 0; frame < step.frames; frame++) {
        withOld(() => {
          old.adim(1 / 60);
        });
        face.step(1 / 60);
        result.frames++;
        if (old.kareHedefi() !== face.frameRate) result.rates++;
        if (result.frames % every && frame < step.frames - 1) continue;
        withOld(() => {
          old.ciz();
        });
        face.draw();
        result.compared++;
        const a = pixelsOf(left);
        const b = pixelsOf(right);
        let pixels = 0;
        let worst = 0;
        for (let i = 0; i < a.length; i += 4) {
          let gap = 0;
          for (let c = 0; c < 4; c++) gap = Math.max(gap, Math.abs((a[i + c] ?? 0) - (b[i + c] ?? 0)));
          if (gap) pixels++;
          worst = Math.max(worst, gap);
        }
        if (pixels && result.different.length < 5) result.different.push({ step: index, frame, pixels, worst });
      }
    }
    face.dispose();
  } catch (error) {
    result.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  } finally {
    Math.random = pageRandom;
  }
  return result;
}

/** Development only: the legacy face above the new one. `npm run face:compare` uses it. */
export default function DevFace() {
  useEffect(() => {
    Object.assign(window, { __compareFace: compare });
  }, []);
  return (
    <div style={{ display: "grid", gap: 12, padding: 12, background: "#17302a" }}>
      <canvas style={{ width: "min(600px, 100%)", aspectRatio: "20 / 9", display: "block" }} />
      <canvas style={{ width: "min(600px, 100%)", aspectRatio: "20 / 9", display: "block" }} />
    </div>
  );
}
