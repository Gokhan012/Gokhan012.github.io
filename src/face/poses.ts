import type { FaceState } from "./contract";
import { clamp, lerp, type Rgb, type TimeOfDay } from "./math";
import type { EmotionId, InternalActId, Pose, PoseKey } from "./types";

export const DARK_INK: Rgb = [29, 25, 38];
export const LIGHT_INK: Rgb = [246, 230, 200];
export const OUTLINE = "#1d1926";
export const CONFETTI_COLORS = ["#f47b2a", "#ffd033", "#2fb3a3", "#8a5bd6", "#e23b3b", "#fff"];
export const EYE_GRADIENT: readonly [string, string] = ["#5f7fd0", "#33406f"];

export const TIME_GROUND: Record<TimeOfDay, string> = {
  morning: "#fdeab8",
  day: "#f7ead2",
  evening: "#f8d3a8",
  night: "#aeb2dc",
};

export const NORMAL: Pose = {
  eyeWidth: 1,
  eyeHeight: 1,
  lid: 0,
  lidRight: 0,
  eyeAngle: 0,
  happy: 0,
  sleep: 0,
  shine: 1,
  crossEye: 0,
  browY: 0,
  browAngle: 0,
  browDiff: 0,
  browVis: 1,
  gazeX: 0,
  gazeY: 0,
  tilt: 0,
  headX: 0,
  headY: 0,
  stretch: 1,
  scale: 1,
  mouthWidth: 9,
  mouthCurve: 3.2,
  mouthOpen: 0,
  mouthVis: 1,
  cheek: 0.35,
  reflect: 0,
  puff: 0,
  sweat: 0,
  night: 0,
  eyeSpin: 0,
  magnifier: 0,
  binoculars: 0,
  teeth: 0,
  tongue: 0,
  quiver: 0,
};

export const POSE_KEYS = Object.keys(NORMAL) as PoseKey[];

export const SPRINGS: Partial<Record<PoseKey, readonly [number, number]>> = {
  gazeX: [420, 34],
  gazeY: [420, 34],
  mouthOpen: [620, 42],
  mouthWidth: [420, 34],
  headX: [75, 11],
  headY: [95, 11],
  tilt: [70, 9],
  stretch: [330, 13],
  scale: [150, 14],
  night: [40, 13],
  eyeSpin: [260, 20],
  magnifier: [160, 15],
  binoculars: [160, 17],
};

export interface StateConfig {
  ground: string;
  pose: Pose;
  sampleTime: number;
}

const makeState = (ground: string, overrides: Partial<Pose>, sampleTime = 0.35): StateConfig => ({
  ground,
  pose: { ...NORMAL, ...overrides },
  sampleTime,
});

export const STATES: Record<FaceState, StateConfig> = {
  waiting: makeState("#f7ead2", {}),
  searching: makeState(
    "#79c5ea",
    { eyeHeight: 0.9, lid: 0.1, lidRight: 0.24, browDiff: 5, mouthWidth: 5, mouthCurve: 0 },
    2.4,
  ),
  found: makeState("#ffd033", {
    eyeWidth: 1.12,
    eyeHeight: 1.14,
    browY: 5,
    mouthWidth: 9,
    mouthCurve: 4,
    mouthOpen: 7,
    reflect: 1,
    cheek: 0.7,
    shine: 1.25,
  }),
  sleeping: makeState("#262b52", {
    sleep: 1,
    browVis: 0,
    mouthWidth: 4,
    mouthCurve: 1.6,
    cheek: 0.5,
    tilt: 0.05,
    headY: 0.5,
  }),
};

/** Blink [interval multiplier, duration multiplier] per state. */
export const BLINK_PROFILE: Partial<Record<FaceState, readonly [number, number]>> = {
  sleeping: [1, 2],
  found: [0.6, 0.8],
};

export const SLOW_ACTS = new Set<InternalActId>([
  "read",
  "daydream",
  "doze",
  "bored",
  "chinRest",
  "yawn",
  "sniff",
  "rain",
  "binoculars",
  "lookAround",
]);

export const ACT_AFTER_EMOTION: Partial<Record<InternalActId, readonly [EmotionId, number]>> = {
  grumpy: ["anger", 0.4],
  holdLaugh: ["joy", 0.4],
  newYear: ["joy", 0.7],
  dance: ["joy", 0.45],
  clap: ["joy", 0.4],
  greet: ["joy", 0.5],
  heart: ["shyness", 0.35],
};

const EMOTION_LEVELS: Record<EmotionId, readonly [Partial<Pose>, Partial<Pose>, Partial<Pose>]> = {
  joy: [
    { mouthCurve: 4.6, mouthWidth: 10, cheek: 0.6, browY: 1.5, shine: 1.12 },
    { mouthCurve: 5, mouthWidth: 11, mouthOpen: 5, teeth: 1, cheek: 0.9, browY: 3.5, shine: 1.35, happy: 0.22 },
    { mouthCurve: 5, mouthWidth: 12.5, mouthOpen: 10, teeth: 1, cheek: 1.25, browY: 5, happy: 1 },
  ],
  sadness: [
    { mouthCurve: 0.6, mouthWidth: 7, browAngle: -0.12, gazeY: 0.2, cheek: 0.2 },
    { mouthCurve: -2.6, mouthWidth: 7, browAngle: -0.28, eyeAngle: -0.14, lid: 0.12, gazeY: 0.45, headY: 0.25, cheek: 0 },
    {
      mouthCurve: -4,
      mouthWidth: 7.5,
      quiver: 1,
      browAngle: -0.38,
      eyeAngle: -0.24,
      lid: 0.18,
      gazeY: 0.4,
      headY: 0.55,
      shine: 1.5,
      cheek: 0,
    },
  ],
  anger: [
    { mouthCurve: -0.4, mouthWidth: 7, browAngle: 0.12, browY: -1.5 },
    { mouthCurve: -2, mouthWidth: 7, browAngle: 0.27, eyeAngle: 0.16, lid: 0.16, browY: -3.5, cheek: 0.7 },
    {
      mouthCurve: -2.6,
      mouthWidth: 10,
      mouthOpen: 3.6,
      teeth: 1,
      browAngle: 0.42,
      eyeAngle: 0.32,
      lid: 0.28,
      browY: -5,
      cheek: 1.3,
    },
  ],
  shyness: [
    { cheek: 0.9, mouthCurve: 3, mouthWidth: 7, gazeX: 0.25 },
    { cheek: 1.4, mouthCurve: 3, mouthWidth: 6, gazeX: 0.6, gazeY: 0.35, tilt: 0.06, browAngle: -0.1 },
    {
      cheek: 1.95,
      mouthCurve: 3.4,
      mouthWidth: 5,
      gazeX: 0.85,
      gazeY: 0.6,
      tilt: 0.12,
      browAngle: -0.18,
      lid: 0.24,
      headY: 0.35,
    },
  ],
};

export function applyEmotion(h: Pose, id: EmotionId, strength: number): void {
  const levels = EMOTION_LEVELS[id];
  const q = clamp(strength, 0, 1) * 3;
  const idx = Math.min(2, Math.floor(q));
  const u = q - idx;
  const from = idx > 0 ? levels[idx - 1] : undefined;
  const to = levels[idx] ?? levels[2];
  const keys = new Set<PoseKey>([
    ...(Object.keys(to) as PoseKey[]),
    ...((from ? Object.keys(from) : []) as PoseKey[]),
  ]);
  for (const k of keys) {
    const a = from && k in from ? (from[k] ?? h[k]) : h[k];
    const b = k in to ? (to[k] ?? h[k]) : h[k];
    h[k] = lerp(a, b, u);
  }
}

/** Keeps eyebrows inside the top edge of the screen for the current head pose. */
export function eyebrowLimit(p: Pose, cx = 0): number {
  const scale = p.scale * p.stretch;
  const y = 40 + (-46.5 - p.headY * 8 + Math.abs(cx * Math.sin(p.tilt)) * 0.6 - 40) / scale;
  return -7 + p.gazeY * 8 - Math.max(22 * p.eyeHeight, 12) - 5.5 - y;
}
