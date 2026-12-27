import { clamp, lerp, TAU } from "./math";
import type { HandPose, HandSpec, OpenBookSpec, Overlay, Pose } from "./types";

type LayerKind = "sahneEsya" | "el" | "toz" | "sinek" | "kelebek" | "kelebek2" | "kedi";

const ENTER_EXIT: Record<
  LayerKind,
  readonly [readonly [number, number, number], readonly [number, number, number]]
> = {
  sahneEsya: [
    [0, 70, 0],
    [0, 90, 0],
  ],
  el: [
    [0, 85, 0],
    [0, 95, 0],
  ],
  toz: [
    [0, 100, 0],
    [0, 120, 0],
  ],
  sinek: [
    [190, -30, 0],
    [150, -60, 0],
  ],
  kelebek: [
    [-140, -20, 0],
    [150, -60, 0],
  ],
  kelebek2: [
    [-150, -20, 0],
    [150, -60, 0],
  ],
  kedi: [
    [0, 0, 0],
    [0, 60, 0],
  ],
};

interface MovableProp {
  x: number;
  y?: number;
  d?: number;
  o?: number;
  poz?: HandPose;
  pozE?: HandPose;
  pq?: number;
}

const isOnScreen = (kind: LayerKind, e: MovableProp): boolean =>
  (e.o ?? 1) > 0.05 &&
  Math.abs(e.x) < 135 &&
  (e.y ?? 41) > -80 &&
  (e.y ?? 41) < (kind === "el" || kind === "toz" ? 100 : 75);

const FADING_KEYS = [
  "kulaklik",
  "yildizlar",
  "numara",
  "balonB",
  "sakiz",
  "yapis",
  "jong",
  "damla",
  "kalpQ",
  "disko",
] as const;

type FadingKey = (typeof FADING_KEYS)[number];

interface Vec4 {
  x: number;
  y: number;
  d: number;
  o: number;
}

interface LayerState {
  f: Vec4;
  w: Vec4;
  h: Vec4;
  g?: { x: number; y: number; o: number };
  veri?: MovableProp;
  cik?: number;
  poz?: HandPose;
  pozE?: HandPose;
  pq?: number;
}

export interface OverlaySmoother {
  layers: Map<string, LayerState>;
  fading: Partial<Record<FadingKey, number>>;
  jongT?: number;
  damlaT: number;
  lastBook: OpenBookSpec | null;
  heartPos: [number, number] | null;
}

export function createOverlaySmoother(): OverlaySmoother {
  return {
    layers: new Map(),
    fading: {},
    damlaT: 0,
    lastBook: null,
    heartPos: null,
  };
}

/** Keeps non-overlay hands from blocking the eyes. */
function avoidEyes(S: Overlay, p: Pose, halfWidth: number): void {
  if (!S.eller) return;
  const ol = p.boyut;
  const by = p.by * 8;
  const bx = p.bx * 14;
  S.eller = S.eller.map((e) => {
    if (e.ustte || e.poz === "kalp") return e;
    const b = e.b ?? 1;
    const yon = e.i;
    const ex = bx + yon * (33 + Math.max(0, yon * p.gx) * 11) * ol;
    const ust = e.y - 26 * b;
    const alt = 40 + (15 - 40) * ol + by + p.gy * 8;
    const dik = clamp((alt - ust - 3) / 12, 0, 1);
    const sinir = ex * yon + (16.5 * p.en + 3) * ol + (19 * b + Math.abs(Math.sin(e.d || 0)) * 9);
    const x = e.x * yon;
    if (dik <= 0 || x >= sinir) return e;
    if (x < 20 * ol) return { ...e, y: e.y + Math.max(0, (alt - ust - 3) * 0.6) };
    return { ...e, x: yon * lerp(x, Math.min(sinir, halfWidth - 9), dik) };
  });
}

const MOVABLE_KEYS = ["sahneEsya", "toz", "sinek", "kedi", "kelebek", "kelebek2"] as const;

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
  for (const hand of S.eller || []) {
    incoming[`el${hand.i}`] = hand;
  }

  for (const name of Object.keys(incoming)) {
    const kind = (name.startsWith("el") ? "el" : name) as LayerKind;
    const e = incoming[name];
    if (!e) continue;
    const h: Vec4 = { x: e.x, y: e.y ?? 0, d: e.d || 0, o: e.o ?? 1 };
    let L = K.get(name);

    if (!L || L.cik !== undefined) {
      const isNew = !L;
      const prevG = L?.g;
      L = { f: { x: 0, y: 0, d: 0, o: 0 }, w: { x: 0, y: 0, d: 0, o: 0 }, h, g: prevG };
      K.set(name, L);
      if (isNew) {
        if (isOnScreen(kind, e) && kind !== "kedi") {
          const [ix, iy, io] = ENTER_EXIT[kind][0];
          L.f.x = ix;
          L.f.y = iy;
          L.f.o = io * h.o;
        }
      } else if (prevG) {
        L.f.x = prevG.x - h.x;
        L.f.y = prevG.y - h.y;
        L.f.o = prevG.o - h.o;
      }
    } else {
      const prev = L.h;
      if (Math.hypot(prev.x - h.x, prev.y - h.y) > 8) {
        L.f.x += prev.x - h.x;
        L.f.y += prev.y - h.y;
      }
      let dd = prev.d - h.d;
      if (Math.abs(dd) > 0.35) {
        dd = (((dd + Math.PI * 3) % TAU) + TAU) % TAU - Math.PI;
        L.f.d += dd;
      }
      if (Math.abs(prev.o - h.o) > 0.2) L.f.o += prev.o - h.o;
    }

    if (kind === "el") {
      const pose: HandPose = e.poz || "acik";
      if (pose !== L.poz) {
        L.pozE = L.poz;
        L.poz = pose;
        L.pq = L.pozE ? 0 : 1;
      }
      L.pq = Math.min(1, (L.pq ?? 1) + dt / 0.17);
    }

    L.h = h;
    for (const k of ["x", "y", "d", "o"] as const) {
      if (!L.f[k] && !L.w[k]) continue;
      for (let i = 0; i < 2; i++) {
        L.w[k] += (-196 * L.f[k] - 28 * L.w[k]) * (dt / 2);
        L.f[k] += L.w[k] * (dt / 2);
      }
      if (Math.abs(L.f[k]) < 0.003 && Math.abs(L.w[k]) < 0.02) L.f[k] = L.w[k] = 0;
    }

    const merged: MovableProp = {
      ...e,
      ...(kind === "el" ? { pozE: L.pozE, pq: L.pq } : {}),
      x: h.x + L.f.x,
      d: h.d + L.f.d,
    };
    if (e.y !== undefined) merged.y = h.y + L.f.y;
    if (e.o !== undefined) merged.o = Math.max(0, h.o + L.f.o);
    L.veri = merged;
    L.g = { x: h.x + L.f.x, y: h.y + L.f.y, o: h.o + L.f.o };
    if (kind !== "el") {
      Object.assign(S, { [name]: merged });
    }
  }

  const hands: HandSpec[] = [];
  for (const [name, L] of K) {
    if (!L.veri) continue;
    const kind = (name.startsWith("el") ? "el" : name) as LayerKind;
    if (!incoming[name]) {
      L.cik = (L.cik ?? 0) + dt;
      const [ex, ey, eo] = ENTER_EXIT[kind][1];
      const q = (L.cik / 0.32) ** 2;
      const v: MovableProp = { ...L.veri, x: L.veri.x + ex * q * (L.veri.x < 0 ? -1 : 1) };
      if (v.y !== undefined) v.y += ey * q;
      if (eo) v.o = (v.o ?? 1) * Math.max(0, 1 - L.cik / 0.22);
      if (q >= 1.2 || !isOnScreen(kind, L.veri) || (eo && (v.o ?? 0) <= 0)) {
        K.delete(name);
        continue;
      }
      L.g = { x: v.x, y: v.y ?? 0, o: v.o ?? 1 };
      if (kind !== "el") Object.assign(S, { [name]: v });
      else {
        hands.push(v as HandSpec);
        continue;
      }
    }
    if (kind === "el") hands.push(L.veri as HandSpec);
  }
  if (hands.length) S.eller = hands;

  const Q = smoother.fading;
  for (const k of FADING_KEYS) {
    const target = typeof S[k] === "number" ? S[k] : 0;
    const scale = k === "balonB" ? 7 : k === "sakiz" ? 50 : 1;
    const prev = Q[k] ?? 0;
    const next = prev + clamp(target - prev, -dt * 6 * scale, dt * 6 * scale);
    Q[k] = next;
    if (next > 0.004) S[k] = next;
    else S[k] = undefined;
  }

  if (S.jong && S.jongT === undefined) S.jongT = smoother.jongT;
  smoother.jongT = S.jongT;
  if (S.damla && S.damlaT === undefined) S.damlaT = (smoother.damlaT += dt);
  else smoother.damlaT = S.damlaT ?? 0;

  if (S.acikKitap) {
    smoother.lastBook = S.acikKitap;
  } else if (smoother.lastBook) {
    const q = smoother.lastBook.q - dt * 5;
    if (q > 0) {
      smoother.lastBook = { q, cevir: 0 };
      S.acikKitap = smoother.lastBook;
    } else {
      smoother.lastBook = null;
    }
  }

  if (S.kalpX !== undefined && S.kalpY !== undefined) {
    smoother.heartPos = [S.kalpX, S.kalpY];
  } else if (S.kalpQ && smoother.heartPos) {
    [S.kalpX, S.kalpY] = smoother.heartPos;
  }
}
