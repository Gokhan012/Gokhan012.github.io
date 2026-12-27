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
  en: 1,
  boy: 1,
  kapak: 0,
  kapakR: 0,
  aci: 0,
  mutlu: 0,
  uyku: 0,
  parilti: 1,
  sasi: 0,
  kasY: 0,
  kasA: 0,
  kasFark: 0,
  kasG: 1,
  gx: 0,
  gy: 0,
  egim: 0,
  bx: 0,
  by: 0,
  esne: 1,
  boyut: 1,
  agizEn: 9,
  agizK: 3.2,
  agizA: 0,
  agizG: 1,
  yanak: 0.35,
  yansi: 0,
  balon: 0,
  ter: 0,
  gece: 0,
  gozD: 0,
  mercek: 0,
  durbun: 0,
  dis: 0,
  dil: 0,
  buk: 0,
};

export const POSE_KEYS = Object.keys(NORMAL) as PoseKey[];

export const SPRINGS: Partial<Record<PoseKey, readonly [number, number]>> = {
  gx: [420, 34],
  gy: [420, 34],
  agizA: [620, 42],
  agizEn: [420, 34],
  bx: [75, 11],
  by: [95, 11],
  egim: [70, 9],
  esne: [330, 13],
  boyut: [150, 14],
  gece: [40, 13],
  gozD: [260, 20],
  mercek: [160, 15],
  durbun: [160, 17],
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
    { boy: 0.9, kapak: 0.1, kapakR: 0.24, kasFark: 5, agizEn: 5, agizK: 0 },
    2.4,
  ),
  found: makeState("#ffd033", {
    en: 1.12,
    boy: 1.14,
    kasY: 5,
    agizEn: 9,
    agizK: 4,
    agizA: 7,
    yansi: 1,
    yanak: 0.7,
    parilti: 1.25,
  }),
  sleeping: makeState("#262b52", {
    uyku: 1,
    kasG: 0,
    agizEn: 4,
    agizK: 1.6,
    yanak: 0.5,
    egim: 0.05,
    by: 0.5,
  }),
};

/** Blink [interval multiplier, duration multiplier] per state. */
export const BLINK_PROFILE: Partial<Record<FaceState, readonly [number, number]>> = {
  sleeping: [1, 2],
  found: [0.6, 0.8],
};

export const SLOW_ACTS = new Set<InternalActId>([
  "oku",
  "hayal",
  "uyukla",
  "sikil",
  "cene",
  "esne",
  "kokla",
  "yagmur",
  "durbun",
  "etraf",
]);

export const ACT_AFTER_EMOTION: Partial<Record<InternalActId, readonly [EmotionId, number]>> = {
  huysuz: ["kizgin", 0.4],
  gulmeTut: ["sevinc", 0.4],
  yilbasi: ["sevinc", 0.7],
  dans: ["sevinc", 0.45],
  alkis: ["sevinc", 0.4],
  tanidik: ["sevinc", 0.5],
  kalpYap: ["utanc", 0.35],
};

const EMOTION_LEVELS: Record<EmotionId, readonly [Partial<Pose>, Partial<Pose>, Partial<Pose>]> = {
  sevinc: [
    { agizK: 4.6, agizEn: 10, yanak: 0.6, kasY: 1.5, parilti: 1.12 },
    { agizK: 5, agizEn: 11, agizA: 5, dis: 1, yanak: 0.9, kasY: 3.5, parilti: 1.35, mutlu: 0.22 },
    { agizK: 5, agizEn: 12.5, agizA: 10, dis: 1, yanak: 1.25, kasY: 5, mutlu: 1 },
  ],
  uzuntu: [
    { agizK: 0.6, agizEn: 7, kasA: -0.12, gy: 0.2, yanak: 0.2 },
    { agizK: -2.6, agizEn: 7, kasA: -0.28, aci: -0.14, kapak: 0.12, gy: 0.45, by: 0.25, yanak: 0 },
    {
      agizK: -4,
      agizEn: 7.5,
      buk: 1,
      kasA: -0.38,
      aci: -0.24,
      kapak: 0.18,
      gy: 0.4,
      by: 0.55,
      parilti: 1.5,
      yanak: 0,
    },
  ],
  kizgin: [
    { agizK: -0.4, agizEn: 7, kasA: 0.12, kasY: -1.5 },
    { agizK: -2, agizEn: 7, kasA: 0.27, aci: 0.16, kapak: 0.16, kasY: -3.5, yanak: 0.7 },
    {
      agizK: -2.6,
      agizEn: 10,
      agizA: 3.6,
      dis: 1,
      kasA: 0.42,
      aci: 0.32,
      kapak: 0.28,
      kasY: -5,
      yanak: 1.3,
    },
  ],
  utanc: [
    { yanak: 0.9, agizK: 3, agizEn: 7, gx: 0.25 },
    { yanak: 1.4, agizK: 3, agizEn: 6, gx: 0.6, gy: 0.35, egim: 0.06, kasA: -0.1 },
    {
      yanak: 1.95,
      agizK: 3.4,
      agizEn: 5,
      gx: 0.85,
      gy: 0.6,
      egim: 0.12,
      kasA: -0.18,
      kapak: 0.24,
      by: 0.35,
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
  const scale = p.boyut * p.esne;
  const y = 40 + (-46.5 - p.by * 8 + Math.abs(cx * Math.sin(p.egim)) * 0.6 - 40) / scale;
  return -7 + p.gy * 8 - Math.max(22 * p.boy, 12) - 5.5 - y;
}
