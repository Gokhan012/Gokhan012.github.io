import { clamp, lerp, smoothstep } from "./math";
import { dropPosition } from "./props";
import type { ActDef, ActHost, DrawItemId, Overlay, Pose, TriggerFn } from "./types";

const FINGER_POS: readonly [number, number] = [63, -20];

const speedUp = (def: ActDef, factor: number): ActDef => ({
  duration: def.duration / factor,
  run(s, h, S, at, m) {
    def.run(s * factor, h, S, (T, g) => at(T / factor, g), m);
  },
});

const firstFly = (s: number, h: Pose, S: Overlay, _at: TriggerFn, m: ActHost): void => {
  let x = Math.sin(s * 2.1) * 70;
  let y = -14 + Math.sin(s * 3.7) * 22;
  const g = 1 - smoothstep(0, 0.7, s);
  x -= g * 70;
  const land = smoothstep(2, 2.5, s) * (1 - smoothstep(4, 4.3, s));
  x = lerp(x, m.ox, land);
  y = lerp(y, m.oy + 8, land);
  const k = smoothstep(4.3, 5.4, s);
  x += k * 150;
  y -= k * 50;
  S.fly = { x, y, landed: land > 0.98 };
  h.gazeX = clamp(x / 60, -1, 1) * (1 - land);
  h.gazeY = lerp(clamp((y + 7) / 36, -1, 1), 0.75, land);
  h.crossEye = land;
  h.browY = 3;
  if (land > 0.9) Object.assign(h, { mouthWidth: 4, mouthCurve: -1, browAngle: -0.2 });
  if (s > 3.7 && s < 4.3) {
    h.tilt = Math.sin(s * 38) * 0.12;
    h.eyeHeight = 0.25;
    h.crossEye = 0;
  }
  if (s > 4.6) Object.assign(h, { mouthCurve: 4.5, cheek: 0.6 });
};

export const LARGE_IDLE_ACTS: Record<
  "fly" | "doze" | "read" | "daydream" | "rain" | "dust" | "cat",
  ActDef
> = {
  fly: {
    duration: 5.6,
    run(s, h, S, at, m) {
      if (!m.episode) {
        firstFly(s, h, S, at, m);
        return;
      }
      if (m.episode === 1) {
        const V = [1.5, 2.6, 3.6];
        const k = V.filter((T) => s > T).length;
        const Y: readonly (readonly [number, number])[] = [
          [-40, -18],
          [46, -30],
          [-20, -34],
          [120, -44],
        ];
        const blend = k ? smoothstep(V[k - 1] ?? 0, (V[k - 1] ?? 0) + 0.22, s) : 1;
        const A = Y[Math.max(0, k - 1)] ?? [0, 0];
        const B = Y[k] ?? [0, 0];
        let x = lerp(A[0], B[0], k ? blend : 1) + Math.sin(s * 9) * 5;
        const y = lerp(A[1], B[1], k ? blend : 1) + Math.cos(s * 11) * 4;
        if (!k) x -= (1 - smoothstep(0, 0.7, s)) * 80;
        S.fly = { x, y, landed: false };
        const T = V.find((q) => s > q - 0.5 && s < q + 0.3);
        if (T !== undefined && s < 4.2) {
          const q = smoothstep(T - 0.5, T - 0.06, s);
          const o = Y[V.indexOf(T)] ?? [0, 0];
          S.hands = [-1, 1].map((i) => ({
            above: 1,
            x: o[0] + i * lerp(40, 8, q > 0.6 ? (q - 0.6) / 0.4 : 0),
            y: o[1] + 26,
            rot: -i * 0.15,
            side: i,
            pose: "stop",
            scale: 0.95,
          }));
        }
        Object.assign(h, {
          gazeX: clamp(x / 60, -1, 1),
          gazeY: clamp((y + 7) / 36, -1, 1),
          browAngle: 0.26,
          eyeAngle: 0.14,
          lid: 0.14,
          browY: -2,
          mouthWidth: 6,
          mouthCurve: -1.6,
        });
        if (s > 4.4) Object.assign(h, { gazeX: 0.9, gazeY: -0.4, browAngle: 0.36, cheek: 1.3, mouthWidth: 5, mouthCurve: -3 });
        V.forEach((time, idx) =>
          at(time, () => {
            const pt = Y[idx] ?? [0, 0];
            m.spawn("star", pt[0], pt[1] + 6, { vx: 0, vy: 0, gravity: 0, life: 0.35, r: 6 });
          }),
        );
        return;
      }
      if (m.episode === 2) {
        const land = smoothstep(1.4, 2, s) * (1 - smoothstep(4.4, 4.8, s));
        const k = smoothstep(4.6, 5.6, s);
        const x = lerp(Math.sin(s * 2.1) * 60 - (1 - smoothstep(0, 0.7, s)) * 70, m.ox, land) + k * 150;
        const y = lerp(-20 + Math.sin(s * 3.7) * 16, m.oy + 8, land) - k * 50;
        S.fly = { x, y, landed: land > 0.98 };
        Object.assign(h, {
          gazeX: clamp(x / 60, -1, 1) * (1 - land),
          gazeY: lerp(clamp((y + 7) / 36, -1, 1), 0.75, land),
          crossEye: land,
          browY: 3,
          browDiff: s < 2.6 ? 6 : 0,
          mouthWidth: s < 2.8 ? 5 : 9,
          mouthCurve: s < 2.8 ? -0.6 : 4,
          cheek: s > 2.8 ? 0.9 : 0.4,
          shine: s > 2.8 ? 1.3 : 1,
        });
        at(4.7, () => {
          m.spawn("heart", m.ox + 14, -10);
        });
        return;
      }
      const land = smoothstep(1.9, 2.4, s) * (1 - smoothstep(4.5, 4.9, s));
      const k = smoothstep(4.7, 5.6, s);
      const a = s * 4.2;
      const x =
        lerp(s < 0.6 ? lerp(130, 58, smoothstep(0, 0.6, s)) : 50 + Math.cos(a) * 30, FINGER_POS[0], land) +
        k * 90;
      const y = lerp(-14 + Math.sin(a) * 22, FINGER_POS[1], land) - k * 50;
      S.fly = { x, y, landed: land > 0.98, fancy: 1 };
      if (s > 1.2) {
        S.hands = [
          {
            x: 70,
            y: 24,
            rot: Math.sin(s * 3) * 0.02 + (s > 4.8 ? Math.sin(s * 14) * 0.25 : 0),
            side: 1,
            pose: s > 4.8 ? "open" : "point",
            scale: 1.1,
          },
        ];
      }
      Object.assign(h, {
        gazeX: 0.8,
        gazeY: clamp((y + 7) / 36, -1, 1),
        headX: 0.15,
        cheek: 1,
        shine: 1.4,
        browY: 4,
        mouthWidth: 11,
        mouthCurve: 5,
        mouthOpen: s < 1.4 || s > 4.7 ? 6 : 0,
        teeth: 1,
        tilt: land > 0.9 ? Math.sin(s * 5) * 0.05 : 0.03,
      });
      at(2.5, () => {
        m.burst("heart", 3, 58, -26, 20);
      });
    },
  },
  doze: {
    duration: 6.4,
    run(s, h, S, at, m) {
      const q = smoothstep(0, 2.6, s) - 0.55 * smoothstep(1.2, 1.35, s) * (1 - smoothstep(1.5, 2.2, s));
      if (s < 4) {
        Object.assign(h, {
          lid: 0.2 + 0.5 * q,
          sleep: s > 2.7 ? 1 : 0,
          headY: 1.5 * q,
          tilt: 0.13 * q,
          gazeX: 0,
          gazeY: 0.5 * q,
          mouthWidth: 4.4,
          mouthCurve: 0.8,
          mouthOpen: s > 3 ? 2 + Math.sin(s * 3) * 1.4 : 0,
          browY: -2 * q,
        });
        if (s > 3) S.thoughtBubble = 6 * smoothstep(3, 3.9, s);
      } else if (s < 4.8) {
        Object.assign(h, { eyeHeight: 1.24, shine: 0.6, browY: 8, mouthWidth: 4, mouthOpen: 5, headY: -0.5 });
      } else {
        Object.assign(h, { gazeX: s < 5.4 ? -0.8 : 0.7, gazeY: 0, cheek: 1.4, browAngle: -0.15, mouthWidth: 7, mouthCurve: 2.6 });
      }
      at(4, () => {
        m.v.headY -= 13;
      });
    },
  },
  read: speedUp(
    {
      duration: 8,
      run(s, h, S) {
        const q = smoothstep(0, 0.6, s) * (1 - smoothstep(7.3, 7.8, s));
        S.openBook = { q, flip: s % 2.6 < 0.45 ? (s % 2.6) / 0.45 : 0 };
        S.showCard = q > 0.5 ? 1 : 0;
        const k = (s * 0.75) % 1;
        Object.assign(h, { gazeY: 0.9, gazeX: k * 1.3 - 0.65, lid: 0.16, headY: -0.55, mouthWidth: 5, mouthCurve: 1.6 });
        if (s > 3.6 && s < 4.7) Object.assign(h, { eyeHeight: 1.18, browY: 7, mouthWidth: 4, mouthOpen: 5, lid: 0 });
        if (s > 5.4 && s < 6.8) {
          Object.assign(h, { happy: 1, mouthWidth: 10, mouthOpen: 5, mouthCurve: 5, headY: -0.6 - 0.25 * Math.abs(Math.sin(s * 9)) });
        }
      },
    },
    1.25,
  ),
  daydream: speedUp(
    {
      duration: 7.4,
      run(s, h, S, at, m) {
        const items: readonly DrawItemId[] = ["teddy", "ball", "apple", "book", "banana"];
        const k = Math.floor((s - 0.6) / 1.5);
        const u = s - 0.6 - k * 1.5;
        h.puff = s > 0.2 && s < 6.8 ? 1 : 0;
        if (k >= 0 && k < 4) {
          S.thoughtItem = items[(k + m.daydreamOffset) % 5];
          S.thoughtItemVis = smoothstep(0, 0.25, u) * (1 - smoothstep(1.25, 1.5, u));
        } else {
          S.thoughtItemVis = 1e-3;
        }
        Object.assign(h, {
          gazeX: 0.8,
          gazeY: -0.6,
          headX: -0.9,
          lid: 0.14,
          shine: 1.35,
          mouthWidth: 8,
          mouthCurve: 3.6,
          cheek: 0.9,
          tilt: 0.08 + Math.sin(s * 1.2) * 0.03,
        });
        if (s > 6.8) Object.assign(h, { gazeX: 0, gazeY: 0, headX: 0, lid: 0, browY: 4 });
        at(0.3, () => {
          m.daydreamOffset = Math.floor(m.random() * 5);
        });
        at(6.8, () => {
          m.burst("star", 4, 60, -14, 30);
        });
      },
    },
    1.2,
  ),
  rain: speedUp(
    {
      duration: 7,
      run(s, h, S) {
        S.rain = s < 6.4 ? 1 : 0;
        S.rainT = s;
        const u = dropPosition(2, s);
        const w = dropPosition(4, s);
        Object.assign(h, { gazeX: clamp(u.x / 62, -1, 1), gazeY: clamp((u.y + 7) / 38, -1, 1), mouthWidth: 5, mouthCurve: 1, browY: 3 });
        if (s > 3 && s < 4.6) {
          Object.assign(h, { gazeX: clamp(w.x / 62, -1, 1), gazeY: clamp((w.y + 7) / 38, -1, 1), browDiff: 5 });
        }
        if (s > 5.7) Object.assign(h, { gazeX: 0, gazeY: 0, mouthWidth: 9, mouthCurve: 4.4, browY: 5, teeth: 0 });
      },
    },
    1.3,
  ),
  dust: {
    duration: 4.8,
    run(s, h, S, at, m) {
      const x = Math.sin(s * 3.2) * 74;
      if (s < 3.3) {
        S.duster = {
          x,
          y: -16 + Math.sin(s * 6.4) * 10 + 80 * (1 - smoothstep(0, 0.4, s)) + 90 * smoothstep(2.9, 3.3, s),
          rot: Math.cos(s * 3.2) * 0.5,
        };
      }
      Object.assign(h, { gazeX: x / 90, gazeY: -0.3, mouthWidth: 7, mouthCurve: 3, browY: 3 });
      if (s > 3.1 && s < 3.75) Object.assign(h, { lid: 0.4, browAngle: -0.3, browY: 6, mouthWidth: 6, mouthOpen: 6, headY: -0.7, gazeX: 0 });
      else if (s >= 3.75 && s < 4.15) Object.assign(h, { eyeHeight: 0.08, headY: 1.1, mouthWidth: 10, mouthOpen: 6, browAngle: 0.3 });
      else if (s >= 4.15) Object.assign(h, { gazeX: 0, cheek: 1.3, mouthWidth: 6, mouthCurve: 3 });
      for (let i = 0; i < 8; i++) {
        at(0.4 + i * 0.33, () => {
          m.spawn("puff", Math.sin((0.4 + i * 0.33) * 3.2) * 74, -14, {
            vx: (m.random() - 0.5) * 14,
            vy: -4,
            gravity: 6,
            life: 1,
            r: 2.6,
          });
        });
      }
      at(3.75, () => {
        m.v.headY += 10;
        m.hit(0.9);
        for (let i = 0; i < 8; i++) {
          m.spawn("puff", (i - 3.5) * 3, 27 + ((i * 7) % 5), {
            vx: (i - 3.5) * 24,
            vy: ((i * 5) % 7) * 4 - 6,
            gravity: 0,
            life: 0.5 + (i % 3) * 0.15,
            r: 2 + (i % 3),
          });
        }
      });
    },
  },
  cat: {
    duration: 7,
    run(s, h, S, at, m) {
      const x =
        s < 2.8
          ? lerp(-m.halfWidth - 26, 10, s / 2.8)
          : s < 4.8
            ? 10
            : lerp(10, m.halfWidth + 30, (s - 4.8) / 2.2);
      const stopped = s >= 2.8 && s < 4.8;
      S.cat = { x, y: 41, stopped, s };
      Object.assign(h, {
        gazeX: clamp(x / 75, -1, 1),
        gazeY: 0.85,
        headX: clamp(x / 120, -0.7, 0.7),
        headY: stopped ? 0.3 : -0.25,
        mouthWidth: 6,
        mouthCurve: 3,
        browY: 4,
        shine: 1.2,
      });
      if (s < 1) Object.assign(h, { eyeHeight: 1.18, mouthOpen: 4, mouthWidth: 4, browY: 7 });
      if (stopped) Object.assign(h, { happy: s > 3.3 ? 1 : 0, cheek: 1.3, mouthWidth: 8, mouthCurve: 5 });
      at(3.4, () => {
        m.burst("heart", 4, 10, 8, 60);
      });
      if (m.episode && S.cat) {
        S.cat.kitten = Math.min(3, m.episode);
        if (s > 0.2 && s < 1.4) Object.assign(h, { mouthWidth: 11, mouthOpen: 6, teeth: 1, shine: 1.5 });
        at(4.1, () => {
          m.burst("heart", 3, -14, 14, 50);
        });
      }
    },
  },
};
