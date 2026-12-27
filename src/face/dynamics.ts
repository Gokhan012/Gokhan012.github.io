import type { FaceState } from "./contract";
import { drawFrame } from "./draw";
import { clamp, hexToRgb, TAU, type Rgb } from "./math";
import {
  applyEmotion,
  BLINK_PROFILE,
  DARK_INK,
  LIGHT_INK,
  NORMAL,
  POSE_KEYS,
  SPRINGS,
} from "./poses";
import type { EmotionId, InternalActId, Pose } from "./types";

export interface ActiveEmotion {
  id: EmotionId;
  s: number;
  hold: number;
  decay: number;
  g: number;
}

export interface InertiaState {
  sal: number;
  salV: number;
  zip: number;
  zipV: number;
  prevX: number | undefined;
  prevY: number | undefined;
  prevVx: number;
  prevVy: number;
}

export interface BlinkState {
  blink: [number, number];
  blinkT: [number, number];
  nextBlink: number;
  longBlinkEye: number | null;
}

export interface Transition {
  t: number;
  x: number;
  y: number;
  prev: { zemin: Rgb; murekkep: Rgb; ad: FaceState };
}

export const makeZeroPose = (): Pose => {
  const out = { ...NORMAL };
  for (const k of POSE_KEYS) out[k] = 0;
  return out;
};

export const createInertia = (): InertiaState => ({
  sal: 0,
  salV: 0,
  zip: 0,
  zipV: 0,
  prevX: undefined,
  prevY: undefined,
  prevVx: 0,
  prevVy: 0,
});

export function stepPoseSprings(p: Pose, v: Pose, h: Pose, calm: boolean, dt: number): void {
  for (const k of POSE_KEYS) {
    if (calm) {
      p[k] = h[k];
      continue;
    }
    const [K, C] = SPRINGS[k] ?? [190, 19];
    for (let i = 0; i < 3; i++) {
      v[k] += ((h[k] - p[k]) * K - v[k] * C) * (dt / 3);
      p[k] += v[k] * (dt / 3);
    }
  }
}

export function stepInertia(st: InertiaState, p: Pose, dt: number): void {
  const X = p.bx * 14 + p.egim * -40;
  const Y = p.by * 8 - p.esne * 30;
  const vx = (X - (st.prevX ?? X)) / Math.max(dt, 0.004);
  const vy = (Y - (st.prevY ?? Y)) / Math.max(dt, 0.004);
  st.prevX = X;
  st.prevY = Y;
  st.salV += -(vx - st.prevVx) * 0.028 - (st.sal * 95 + st.salV * 4.6) * dt;
  st.zipV += -(vy - st.prevVy) * 0.02 - (st.zip * 150 + st.zipV * 7) * dt;
  st.prevVx = vx;
  st.prevVy = vy;
  st.sal = clamp(st.sal + st.salV * dt, -1.3, 1.3);
  st.zip = clamp(st.zip + st.zipV * dt, -1.4, 1.4);
}

export function stepColors(
  ground: Rgb,
  ink: Rgb,
  targetGroundHex: string,
  sleeping: boolean,
  calm: boolean,
  dt: number,
): void {
  const targetGround = hexToRgb(targetGroundHex);
  const targetInk = sleeping ? LIGHT_INK : DARK_INK;
  const f = calm ? 1 : 1 - Math.exp(-dt * 9);
  for (let i = 0; i < 3; i++) {
    ground[i] = (ground[i] ?? 0) + ((targetGround[i] ?? 0) - (ground[i] ?? 0)) * f;
    ink[i] = (ink[i] ?? 0) + ((targetInk[i] ?? 0) - (ink[i] ?? 0)) * f;
  }
}

export function stepBlink(
  b: BlinkState,
  p: Pose,
  state: FaceState,
  actId: InternalActId | null,
  t: number,
  calm: boolean,
  random: () => number,
): void {
  if (!calm && t > b.nextBlink) {
    b.blinkT = [t, t];
    b.nextBlink = t + (random() < 0.18 ? 0.32 : 2 + random() * 3.4) * (BLINK_PROFILE[state]?.[0] ?? 1);
  }
  const openFactor = 1 - Math.max(p.mutlu, p.uyku);
  for (const i of [0, 1] as const) {
    const slow = actId === "sikil" ? 2.4 : (BLINK_PROFILE[state]?.[1] ?? 1);
    const q = (t - b.blinkT[i]) / slow;
    const uz = b.longBlinkEye === i ? 0.5 : 0;
    const val = q < 0 ? 0 : q < 0.07 ? q / 0.07 : q < 0.09 + uz ? 1 : clamp(1 - (q - 0.09 - uz) / 0.13, 0, 1);
    if (q > 1 && uz) b.longBlinkEye = null;
    b.blink[i] = val * 0.94 * clamp(openFactor, 0, 1);
  }
}

export function renderWithTransition(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseState: Parameters<typeof drawFrame>[3],
  transition: Transition | null,
  t: number,
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.save();
  const q = transition ? (t - transition.t) / 0.5 : 1;
  if (transition && q < 1) {
    drawFrame(ctx, w, h, { ...baseState, ...transition.prev });
    ctx.beginPath();
    ctx.arc(
      w / 2 + (transition.x * h) / 100,
      h / 2 + (transition.y * h) / 100,
      h * 2.9 * q * q * (3 - 2 * q) + 1,
      0,
      TAU,
    );
    ctx.clip();
  }
  drawFrame(ctx, w, h, baseState);
  ctx.restore();
}

export function isNewYearWindow(now: Date): boolean {
  return (
    now.getMonth() === 11 &&
    now.getDate() === 31 &&
    now.getHours() === 23 &&
    now.getMinutes() === 59 &&
    now.getSeconds() >= 48 &&
    now.getSeconds() < 51
  );
}

export function applyWaitingMood(h: Pose, t: number, mood: number, hour: number): void {
  h.bx += Math.sin(t * 0.37) * 0.1 + Math.sin(t * 0.23 + 2) * 0.09;
  h.egim += Math.sin(t * 0.29 + 1) * 0.022;
  h.by += Math.sin(t * 0.41) * 0.05;
  h.agizK += mood * 2.6;
  if (mood > 0.35) {
    h.yanak += 0.35;
    h.parilti += 0.15;
    h.by += -0.15 * Math.abs(Math.sin(t * 2.4));
  }
  if (mood < -0.35) {
    h.aci = 0.1;
    h.kapak += 0.1;
    h.kasY -= 2;
    h.kasA = 0.12;
  }
  if (hour < 9) h.kapak += 0.14;
  else if (hour >= 21) h.kapak += 0.08;
}

export function stepEmotion(
  D: ActiveEmotion,
  h: Pose,
  state: FaceState,
  t: number,
  dt: number,
  calm: boolean,
): ActiveEmotion | null {
  if (D.hold > 0) D.hold -= dt;
  else D.s *= Math.exp(-dt / D.decay);
  if (D.s < 0.04) return null;
  if (state === "waiting") {
    D.g = Math.min(1, D.g + dt * 5);
    applyEmotion(h, D.id, D.s * D.g);
    if (!calm && D.s > 0.7) {
      if (D.id === "sevinc") {
        h.by -= Math.abs(Math.sin(t * 7.5)) * 0.5 * (D.s - 0.4);
        h.egim += Math.sin(t * 7.5) * 0.05;
      } else if (D.id === "kizgin") {
        h.bx += Math.sin(t * 47) * 0.025;
      }
    }
  }
  return D;
}

export interface ShakeState {
  freeze: number;
  shake: number;
  frame: number;
  offset: [number, number] | null;
}

export const createShake = (): ShakeState => ({
  freeze: 0,
  shake: 0,
  frame: 0,
  offset: null,
});

export function triggerHit(st: ShakeState, calm: boolean, strength = 1): void {
  if (calm) return;
  st.freeze = 0.045 + 0.035 * strength;
  st.shake = Math.max(st.shake, 2.6 * strength);
}

export function stepShakeFreeze(st: ShakeState, rawDt: number): number {
  let dt = rawDt;
  if (st.shake > 0) {
    st.shake *= Math.exp(-dt * 11);
    st.frame++;
    st.offset = [Math.sin(st.frame * 2.4) * st.shake, Math.cos(st.frame * 3.1) * st.shake * 0.8];
    if (st.shake < 0.08) {
      st.shake = 0;
      st.offset = null;
    }
  }
  if (st.freeze > 0) {
    st.freeze -= dt;
    dt *= 0.06;
  }
  return dt;
}

export function buildEmotion(
  prev: ActiveEmotion | null,
  id: EmotionId,
  strength: number,
  opts: { add?: boolean; hold?: number; decay?: number } = {},
): { next: ActiveEmotion; level: 0 | 1 | 2 } {
  const prevS = prev?.id === id ? prev.s : 0;
  const s = clamp(opts.add ? prevS + strength : strength, 0, 1);
  const level: 0 | 1 | 2 = s > 0.72 ? 2 : s > 0.38 ? 1 : 0;
  return {
    next: {
      id,
      s,
      hold: opts.hold ?? 0.8 + s * 1.6,
      decay: opts.decay ?? 3.2,
      g: prev?.id === id ? prev.g : 0,
    },
    level,
  };
}

export function applyLovePose(h: Pose, t: number, calm: boolean): void {
  Object.assign(h, {
    mutlu: 1,
    kapak: 0,
    kapakR: 0,
    aci: 0,
    yanak: 1,
    agizEn: 9,
    agizK: 5,
    agizA: 0,
    kasA: 0,
    kasY: 2,
    ter: 0,
  });
  if (!calm) h.egim += Math.sin(t * 7) * 0.06;
}
