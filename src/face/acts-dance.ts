import { lerp, smoothstep, TAU } from "./math";
import type { ActDef } from "./types";

export const DANCE_ACTS: Record<
  "dance" | "robotDance" | "disco" | "waltz" | "folkDance" | "music",
  ActDef
> = {
  dance: {
    duration: 6,
    run(s, h, S) {
      const v = (s * Math.PI) / 0.42;
      const y = Math.sin(v);
      const z = Math.abs(y);
      const k = Math.floor(s / 1.68) % 3;
      S.hands = [-1, 1].map((i) => ({
        x: i * (80 - (k === 1 ? 14 * z : 0)),
        y: k === 0 ? 8 + i * y * 20 : k === 1 ? -4 - z * 10 : 22 - z * 18,
        rot: i * (0.15 + (k === 2 ? y * 0.5 * i : 0.2 * z)),
        side: i,
      }));
      Object.assign(h, {
        gazeX: 0,
        gazeY: 0,
        headX: y * 0.75,
        headY: 0.35 - z * 0.8,
        tilt: y * (k === 2 ? -0.15 : 0.12),
        stretch: 0.94 + z * 0.09,
        scale: 0.92,
        happy: k === 1 ? 1 : 0,
        mouthWidth: 11,
        mouthOpen: 4 + z * 4,
        mouthCurve: 5,
        teeth: 1,
        cheek: 0.9,
        shine: 1.3,
      });
      if (s > 5.5) Object.assign(h, { headX: 0, headY: -0.3, tilt: 0 });
    },
  },
  robotDance: {
    duration: 7,
    run(s, h, S) {
      const B = 0.44;
      const k = Math.floor(s / B);
      const u = (s - k * B) / B;
      const poses: readonly (readonly [number, number])[] = [
        [0, 0],
        [-0.9, 0.08],
        [-0.9, -0.06],
        [0.9, -0.08],
        [0.9, 0.06],
        [0, 0],
        [0, 0.1],
        [0, -0.1],
      ];
      const P = poses[k % 8] ?? [0, 0];
      const beat = u < 0.18 ? 1 : 0;
      Object.assign(h, {
        headX: P[0],
        tilt: P[1],
        gazeX: P[0],
        gazeY: k % 4 === 3 ? -0.5 : 0.1,
        headY: k % 2 ? 0.35 : -0.1,
        stretch: beat ? 0.95 : 1,
        mouthWidth: 9,
        mouthCurve: k % 2 ? 0 : 0.2,
        mouthOpen: beat ? 4 : 0,
        teeth: 1,
        lid: k % 8 > 5 ? 0.3 : 0.08,
        browDiff: k % 8 === 4 ? 9 : 0,
        scale: 0.92,
      });
      const handData: readonly (readonly [number, number, number, number])[] = [
        [24, 0.1, -10, -0.1],
        [-6, 0.9, 24, 0],
        [-6, 1.4, 10, 0.3],
        [24, 0, -6, -0.9],
        [10, -0.3, -6, -1.4],
        [4, 0.1, 4, -0.1],
        [-14, 0, 30, 0],
        [30, 0, -14, 0],
      ];
      const d = handData[k % 8] ?? [0, 0, 0, 0];
      S.hands = [
        { x: -82, y: d[0], rot: d[1] * 0.6, side: -1, pose: k % 2 ? "stop" : "fist" },
        { x: 82, y: d[2], rot: d[3] * 0.6, side: 1, pose: k % 2 ? "fist" : "stop" },
      ];
      if (s > 6.4) S.hands = undefined;
    },
  },
  disco: {
    duration: 8,
    run(s, h, S) {
      const B = 0.48;
      const k = Math.floor(s / B);
      const v = (s * Math.PI) / B;
      const z = Math.abs(Math.sin(v));
      S.disco = smoothstep(0, 0.5, s) * (1 - smoothstep(7.4, 7.9, s));
      const grounds = ["#7a6bd0", "#4d9bd6", "#d977b8", "#e59a4f"];
      S.ground = grounds[Math.floor(k / 4) % 4];
      const u = k % 2;
      Object.assign(h, {
        headX: (k % 4 < 2 ? 1 : -1) * 0.5 * (1 - z * 0.3),
        headY: 0.4 - z * 0.6,
        tilt: k % 4 < 2 ? 0.1 : -0.1,
        gazeX: u ? 0.7 : -0.3,
        gazeY: u ? -0.7 : 0.4,
        mouthWidth: 11,
        mouthOpen: 5,
        mouthCurve: 5,
        teeth: 1,
        lid: 0.14,
        browDiff: 5,
        shine: 1.6,
        scale: 0.9,
      });
      if (s < 7.3) {
        S.hands = [
          u
            ? { x: 80, y: -2, rot: 0.35, side: 1, pose: "point" }
            : { x: 84, y: 34, rot: -0.75, side: 1, pose: "point" },
          { x: -80, y: 32 - z * 4, rot: -0.2, side: -1, pose: "fist" },
        ];
      }
    },
  },
  waltz: {
    duration: 9,
    run(s, h, S, at, m) {
      const v = (s * TAU) / 2.7;
      const q = smoothstep(0, 0.6, s) * (1 - smoothstep(8.2, 8.8, s));
      Object.assign(h, {
        headX: Math.sin(v) * 1.15 * q,
        headY: 0.2 - Math.abs(Math.cos(v)) * 0.45,
        tilt: Math.sin(v - 0.5) * 0.13 * q,
        gazeX: Math.sin(v + 0.4) * 0.4,
        gazeY: -0.1,
        happy: Math.sin(v / 2) > 0.2 ? 1 : 0,
        mouthWidth: 9,
        mouthCurve: 4.6,
        cheek: 1,
        shine: 1.3,
        scale: 0.93,
      });
      S.hands =
        q > 0.02
          ? [
              { x: -74 + Math.sin(v) * 14, y: lerp(90, 14 - Math.cos(v) * 8, q), rot: 0.25, side: -1 },
              { x: 74 + Math.sin(v) * 14, y: lerp(90, 6 + Math.cos(v) * 8, q), rot: -0.2, side: 1 },
            ]
          : undefined;
      for (let i = 0; i < 19; i++) {
        at(0.15 + i * 0.45, () => {
          if (i % 3 === 0) {
            m.spawn("note", (i % 2 ? 1 : -1) * 66, 6, {
              vx: (i % 2 ? 1 : -1) * 8,
              vy: -20,
              gravity: 0,
              life: 1.6,
              r: 4,
            });
          }
        });
      }
    },
  },
  folkDance: {
    duration: 8,
    run(s, h, S) {
      const B = 0.4;
      const v = (s * Math.PI) / B;
      const z = Math.abs(Math.sin(v));
      const k = Math.floor(s / B) % 4;
      const q = smoothstep(0, 0.4, s) * (1 - smoothstep(7.3, 7.8, s));
      Object.assign(h, {
        headX: (k < 2 ? -0.35 : 0.45) + Math.sin(v) * 0.12,
        headY: 0.4 - z * 0.85,
        tilt: k < 2 ? -0.05 : 0.06,
        stretch: 0.94 + z * 0.09,
        gazeX: 0.4,
        gazeY: -0.25,
        mouthWidth: 12,
        mouthOpen: 7 + z * 3,
        mouthCurve: 5,
        teeth: 1,
        cheek: 1.1,
        happy: s % 3.2 > 1.9 ? 1 : 0,
        browY: 5,
        scale: 0.92,
      });
      const x = 78;
      const y = lerp(90, -2 - z * 7, q);
      const rot = Math.sin((s * TAU) / 0.8) * 0.3;
      S.hands = [
        { x, y, rot, side: 1, pose: "fist" },
        { x: -86, y: lerp(90, 30 - z * 6, q), rot: -0.12, side: -1, pose: "fist" },
      ];
      S.handkerchief = { x: x + Math.sin(rot) * 16, y: y - 14 * 1.25, q, w: s };
    },
  },
  music: {
    duration: 7.4,
    run(s, h, S, at, m) {
      const v = (s * Math.PI) / 0.46;
      const z = Math.abs(Math.sin(v));
      S.headphones = smoothstep(0, 0.4, s) * (1 - smoothstep(7, 7.4, s));
      Object.assign(h, {
        happy: s % 3.68 > 1.84 ? 1 : 0,
        headY: 0.5 - z * 0.9,
        tilt: Math.sin(v) * 0.11,
        headX: Math.sin(v) * 0.4,
        stretch: 0.93 + z * 0.1,
        mouthWidth: 8 + z * 2,
        mouthCurve: 4.5,
        mouthOpen: z * 5,
        gazeX: 0,
        gazeY: 0,
        cheek: 0.8,
      });
      for (let i = 0; i < 15; i++) {
        at(0.3 + i * 0.46, () => {
          if (i % 2) {
            m.spawn("note", i % 4 > 1 ? 70 : -70, 10, {
              vx: (i % 4 > 1 ? 1 : -1) * 10,
              vy: -26,
              gravity: 0,
              life: 1.5,
              r: 4,
            });
          }
        });
      }
    },
  },
};
