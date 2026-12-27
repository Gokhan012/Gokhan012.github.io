import { clamp, lerp, TAU } from "./math";
import type { HandPose, HandSpec, OpenBookSpec, Overlay, Pose } from "./types";

type LayerKind = "sceneItem" | "hand" | "duster" | "fly" | "butterfly" | "butterfly2" | "cat";

const ENTER_EXIT: Record<
  LayerKind,
  readonly [readonly [number, number, number], readonly [number, number, number]]
> = {
  sceneItem: [
    [0, 70, 0],
    [0, 90, 0],
  ],
  hand: [
    [0, 85, 0],
    [0, 95, 0],
  ],
  duster: [
    [0, 100, 0],
    [0, 120, 0],
  ],
  fly: [
    [190, -30, 0],
    [150, -60, 0],
  ],
  butterfly: [
    [-140, -20, 0],
    [150, -60, 0],
  ],
  butterfly2: [
    [-150, -20, 0],
    [150, -60, 0],
  ],
  cat: [
    [0, 0, 0],
    [0, 60, 0],
  ],
};

interface MovableProp {
  x: number;
  y?: number;
  rot?: number;
  scale?: number;
  pose?: HandPose;
  prevPose?: HandPose;
  poseMix?: number;
}

const isOnScreen = (kind: LayerKind, e: MovableProp): boolean =>
  (e.scale ?? 1) > 0.05 &&
  Math.abs(e.x) < 135 &&
  (e.y ?? 41) > -80 &&
  (e.y ?? 41) < (kind === "hand" || kind === "duster" ? 100 : 75);

const FADING_KEYS = [
  "headphones",
  "stars",
  "showCard",
  "thoughtBubble",
  "bubblegum",
  "gumSplat",
  "juggle",
  "rain",
  "heartVis",
  "disco",
] as const;

type FadingKey = (typeof FADING_KEYS)[number];

interface Vec4 {
  x: number;
  y: number;
  rot: number;
  scale: number;
}

interface LayerState {
  f: Vec4;
  w: Vec4;
  h: Vec4;
  g?: { x: number; y: number; o: number };
  data?: MovableProp;
  exiting?: number;
  pose?: HandPose;
  prevPose?: HandPose;
  poseMix?: number;
}

export interface OverlaySmoother {
  layers: Map<string, LayerState>;
  fading: Partial<Record<FadingKey, number>>;
  juggleT?: number;
  rainT: number;
  lastBook: OpenBookSpec | null;
  heartPos: [number, number] | null;
}

export function createOverlaySmoother(): OverlaySmoother {
  return {
    layers: new Map(),
    fading: {},
    rainT: 0,
    lastBook: null,
    heartPos: null,
  };
}

/** Keeps non-overlay hands from blocking the eyes. */
function avoidEyes(S: Overlay, p: Pose, halfWidth: number): void {
  if (!S.hands) return;
  const scale = p.scale;
  const bodyY = p.headY * 8;
  const bodyX = p.headX * 14;
  S.hands = S.hands.map((e) => {
    if (e.above || e.pose === "heart") return e;
    const b = e.scale ?? 1;
    const dir = e.side;
    const ex = bodyX + dir * (33 + Math.max(0, dir * p.gazeX) * 11) * scale;
    const top = e.y - 26 * b;
    const bottom = 40 + (15 - 40) * scale + bodyY + p.gazeY * 8;
    const vert = clamp((bottom - top - 3) / 12, 0, 1);
    const limit = ex * dir + (16.5 * p.eyeWidth + 3) * scale + (19 * b + Math.abs(Math.sin(e.rot || 0)) * 9);
    const x = e.x * dir;
    if (vert <= 0 || x >= limit) return e;
    if (x < 20 * scale) return { ...e, y: e.y + Math.max(0, (bottom - top - 3) * 0.6) };
    return { ...e, x: dir * lerp(x, Math.min(limit, halfWidth - 9), vert) };
  });
}

const MOVABLE_KEYS = ["sceneItem", "duster", "fly", "cat", "butterfly", "butterfly2"] as const;

export function smoothOverlays(
  smoother: OverlaySmoother,
  S: Overlay,
  p: Pose,
  halfWidth: number,
  dt: number,
): void {
  avoidEyes(S, p, halfWidth);
  const K = smoother.layers;
  const incoming: Record<string, MovableProp> = {};

  for (const k of MOVABLE_KEYS) {
    const val = S[k];
    if (val) incoming[k] = val;
  }
  for (const hand of S.hands || []) {
    incoming[`hand${hand.side}`] = hand;
  }

  for (const name of Object.keys(incoming)) {
    const kind = (name.startsWith("hand") ? "hand" : name) as LayerKind;
    const e = incoming[name];
    if (!e) continue;
    const h: Vec4 = { x: e.x, y: e.y ?? 0, rot: e.rot || 0, scale: e.scale ?? 1 };
    let L = K.get(name);

    if (!L || L.exiting !== undefined) {
      const isNew = !L;
      const prevG = L?.g;
      L = { f: { x: 0, y: 0, rot: 0, scale: 0 }, w: { x: 0, y: 0, rot: 0, scale: 0 }, h, g: prevG };
      K.set(name, L);
      if (isNew) {
        if (isOnScreen(kind, e) && kind !== "cat") {
          const [ix, iy, inOffset] = ENTER_EXIT[kind][0];
          L.f.x = ix;
          L.f.y = iy;
          L.f.scale = inOffset * h.scale;
        }
      } else if (prevG) {
        L.f.x = prevG.x - h.x;
        L.f.y = prevG.y - h.y;
        L.f.scale = prevG.o - h.scale;
      }
    } else {
      const prev = L.h;
      if (Math.hypot(prev.x - h.x, prev.y - h.y) > 8) {
        L.f.x += prev.x - h.x;
        L.f.y += prev.y - h.y;
      }
      let dRot = prev.rot - h.rot;
      if (Math.abs(dRot) > 0.35) {
        dRot = (((dRot + Math.PI * 3) % TAU) + TAU) % TAU - Math.PI;
        L.f.rot += dRot;
      }
      if (Math.abs(prev.scale - h.scale) > 0.2) L.f.scale += prev.scale - h.scale;
    }

    if (kind === "hand") {
      const pose: HandPose = e.pose || "open";
      if (pose !== L.pose) {
        L.prevPose = L.pose;
        L.pose = pose;
        L.poseMix = L.prevPose ? 0 : 1;
      }
      L.poseMix = Math.min(1, (L.poseMix ?? 1) + dt / 0.17);
    }

    L.h = h;
    for (const k of ["x", "y", "rot", "scale"] as const) {
      if (!L.f[k] && !L.w[k]) continue;
      for (let i = 0; i < 2; i++) {
        L.w[k] += (-196 * L.f[k] - 28 * L.w[k]) * (dt / 2);
        L.f[k] += L.w[k] * (dt / 2);
      }
      if (Math.abs(L.f[k]) < 0.003 && Math.abs(L.w[k]) < 0.02) L.f[k] = L.w[k] = 0;
    }

    const merged: MovableProp = {
      ...e,
      ...(kind === "hand" ? { prevPose: L.prevPose, poseMix: L.poseMix } : {}),
      x: h.x + L.f.x,
      rot: h.rot + L.f.rot,
    };
    if (e.y !== undefined) merged.y = h.y + L.f.y;
    if (e.scale !== undefined) merged.scale = Math.max(0, h.scale + L.f.scale);
    L.data = merged;
    L.g = { x: h.x + L.f.x, y: h.y + L.f.y, o: h.scale + L.f.scale };
    if (kind !== "hand") {
      Object.assign(S, { [name]: merged });
    }
  }

  const hands: HandSpec[] = [];
  for (const [name, L] of K) {
    if (!L.data) continue;
    const kind = (name.startsWith("hand") ? "hand" : name) as LayerKind;
    if (!incoming[name]) {
      L.exiting = (L.exiting ?? 0) + dt;
      const [ex, ey, eyeX] = ENTER_EXIT[kind][1];
      const q = (L.exiting / 0.32) ** 2;
      const v: MovableProp = { ...L.data, x: L.data.x + ex * q * (L.data.x < 0 ? -1 : 1) };
      if (v.y !== undefined) v.y += ey * q;
      if (eyeX) v.scale = (v.scale ?? 1) * Math.max(0, 1 - L.exiting / 0.22);
      if (q >= 1.2 || !isOnScreen(kind, L.data) || (eyeX && (v.scale ?? 0) <= 0)) {
        K.delete(name);
        continue;
      }
      L.g = { x: v.x, y: v.y ?? 0, o: v.scale ?? 1 };
      if (kind !== "hand") Object.assign(S, { [name]: v });
      else {
        hands.push(v as HandSpec);
        continue;
      }
    }
    if (kind === "hand") hands.push(L.data as HandSpec);
  }
  if (hands.length) S.hands = hands;

  const Q = smoother.fading;
  for (const k of FADING_KEYS) {
    const target = typeof S[k] === "number" ? S[k] : 0;
    const scale = k === "thoughtBubble" ? 7 : k === "bubblegum" ? 50 : 1;
    const prev = Q[k] ?? 0;
    const next = prev + clamp(target - prev, -dt * 6 * scale, dt * 6 * scale);
    Q[k] = next;
    if (next > 0.004) S[k] = next;
    else S[k] = undefined;
  }

  if (S.juggle && S.juggleT === undefined) S.juggleT = smoother.juggleT;
  smoother.juggleT = S.juggleT;
  if (S.rain && S.rainT === undefined) S.rainT = (smoother.rainT += dt);
  else smoother.rainT = S.rainT ?? 0;

  if (S.openBook) {
    smoother.lastBook = S.openBook;
  } else if (smoother.lastBook) {
    const q = smoother.lastBook.q - dt * 5;
    if (q > 0) {
      smoother.lastBook = { q, flip: 0 };
      S.openBook = smoother.lastBook;
    } else {
      smoother.lastBook = null;
    }
  }

  if (S.heartX !== undefined && S.heartY !== undefined) {
    smoother.heartPos = [S.heartX, S.heartY];
  } else if (S.heartVis && smoother.heartPos) {
    [S.heartX, S.heartY] = smoother.heartPos;
  }
}
