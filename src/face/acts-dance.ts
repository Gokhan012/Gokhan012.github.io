import { lerp, smoothstep, TAU } from "./math";
import type { ActDef } from "./types";

export const DANCE_ACTS: Record<
  "dans" | "dansRobot" | "dansDisko" | "dansVals" | "dansHalay" | "muzik",
  ActDef
> = {
  dans: {
    sure: 6,
    f(s, h, S) {
      const v = (s * Math.PI) / 0.42;
      const y = Math.sin(v);
      const z = Math.abs(y);
      const k = Math.floor(s / 1.68) % 3;
      S.eller = [-1, 1].map((i) => ({
        x: i * (80 - (k === 1 ? 14 * z : 0)),
        y: k === 0 ? 8 + i * y * 20 : k === 1 ? -4 - z * 10 : 22 - z * 18,
        d: i * (0.15 + (k === 2 ? y * 0.5 * i : 0.2 * z)),
        i,
      }));
      Object.assign(h, {
        gx: 0,
        gy: 0,
        bx: y * 0.75,
        by: 0.35 - z * 0.8,
        egim: y * (k === 2 ? -0.15 : 0.12),
        esne: 0.94 + z * 0.09,
        boyut: 0.92,
        mutlu: k === 1 ? 1 : 0,
        agizEn: 11,
        agizA: 4 + z * 4,
        agizK: 5,
        dis: 1,
        yanak: 0.9,
        parilti: 1.3,
      });
      if (s > 5.5) Object.assign(h, { bx: 0, by: -0.3, egim: 0 });
    },
  },
  dansRobot: {
    sure: 7,
    f(s, h, S) {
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
      const vur = u < 0.18 ? 1 : 0;
      Object.assign(h, {
        bx: P[0],
        egim: P[1],
        gx: P[0],
        gy: k % 4 === 3 ? -0.5 : 0.1,
        by: k % 2 ? 0.35 : -0.1,
        esne: vur ? 0.95 : 1,
        agizEn: 9,
        agizK: k % 2 ? 0 : 0.2,
        agizA: vur ? 4 : 0,
        dis: 1,
        kapak: k % 8 > 5 ? 0.3 : 0.08,
        kasFark: k % 8 === 4 ? 9 : 0,
        boyut: 0.92,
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
      S.eller = [
        { x: -82, y: d[0], d: d[1] * 0.6, i: -1, poz: k % 2 ? "dur" : "yumruk" },
        { x: 82, y: d[2], d: d[3] * 0.6, i: 1, poz: k % 2 ? "yumruk" : "dur" },
      ];
      if (s > 6.4) S.eller = undefined;
    },
  },
  dansDisko: {
    sure: 8,
    f(s, h, S) {
      const B = 0.48;
      const k = Math.floor(s / B);
      const v = (s * Math.PI) / B;
      const z = Math.abs(Math.sin(v));
      S.disko = smoothstep(0, 0.5, s) * (1 - smoothstep(7.4, 7.9, s));
      const grounds = ["#7a6bd0", "#4d9bd6", "#d977b8", "#e59a4f"];
      S.zemin = grounds[Math.floor(k / 4) % 4];
      const u = k % 2;
      Object.assign(h, {
        bx: (k % 4 < 2 ? 1 : -1) * 0.5 * (1 - z * 0.3),
        by: 0.4 - z * 0.6,
        egim: k % 4 < 2 ? 0.1 : -0.1,
        gx: u ? 0.7 : -0.3,
        gy: u ? -0.7 : 0.4,
        agizEn: 11,
        agizA: 5,
        agizK: 5,
        dis: 1,
        kapak: 0.14,
        kasFark: 5,
        parilti: 1.6,
        boyut: 0.9,
      });
      if (s < 7.3) {
        S.eller = [
          u
            ? { x: 80, y: -2, d: 0.35, i: 1, poz: "isaret" }
            : { x: 84, y: 34, d: -0.75, i: 1, poz: "isaret" },
          { x: -80, y: 32 - z * 4, d: -0.2, i: -1, poz: "yumruk" },
        ];
      }
    },
  },
  dansVals: {
    sure: 9,
    f(s, h, S, an, m) {
      const v = (s * TAU) / 2.7;
      const q = smoothstep(0, 0.6, s) * (1 - smoothstep(8.2, 8.8, s));
      Object.assign(h, {
        bx: Math.sin(v) * 1.15 * q,
        by: 0.2 - Math.abs(Math.cos(v)) * 0.45,
        egim: Math.sin(v - 0.5) * 0.13 * q,
        gx: Math.sin(v + 0.4) * 0.4,
        gy: -0.1,
        mutlu: Math.sin(v / 2) > 0.2 ? 1 : 0,
        agizEn: 9,
        agizK: 4.6,
        yanak: 1,
        parilti: 1.3,
        boyut: 0.93,
      });
      S.eller =
        q > 0.02
          ? [
              { x: -74 + Math.sin(v) * 14, y: lerp(90, 14 - Math.cos(v) * 8, q), d: 0.25, i: -1 },
              { x: 74 + Math.sin(v) * 14, y: lerp(90, 6 + Math.cos(v) * 8, q), d: -0.2, i: 1 },
            ]
          : undefined;
      for (let i = 0; i < 19; i++) {
        an(0.15 + i * 0.45, () => {
          if (i % 3 === 0) {
            m.spawn("note", (i % 2 ? 1 : -1) * 66, 6, {
              vx: (i % 2 ? 1 : -1) * 8,
              vy: -20,
              g: 0,
              o: 1.6,
              r: 4,
            });
          }
        });
      }
    },
  },
  dansHalay: {
    sure: 8,
    f(s, h, S) {
      const B = 0.4;
      const v = (s * Math.PI) / B;
      const z = Math.abs(Math.sin(v));
      const k = Math.floor(s / B) % 4;
      const q = smoothstep(0, 0.4, s) * (1 - smoothstep(7.3, 7.8, s));
      Object.assign(h, {
        bx: (k < 2 ? -0.35 : 0.45) + Math.sin(v) * 0.12,
        by: 0.4 - z * 0.85,
        egim: k < 2 ? -0.05 : 0.06,
        esne: 0.94 + z * 0.09,
        gx: 0.4,
        gy: -0.25,
        agizEn: 12,
        agizA: 7 + z * 3,
        agizK: 5,
        dis: 1,
        yanak: 1.1,
        mutlu: s % 3.2 > 1.9 ? 1 : 0,
        kasY: 5,
        boyut: 0.92,
      });
      const x = 78;
      const y = lerp(90, -2 - z * 7, q);
      const d = Math.sin((s * TAU) / 0.8) * 0.3;
      S.eller = [
        { x, y, d, i: 1, poz: "yumruk" },
        { x: -86, y: lerp(90, 30 - z * 6, q), d: -0.12, i: -1, poz: "yumruk" },
      ];
      S.mendil = { x: x + Math.sin(d) * 16, y: y - 14 * 1.25, q, w: s };
    },
  },
  muzik: {
    sure: 7.4,
    f(s, h, S, an, m) {
      const v = (s * Math.PI) / 0.46;
      const z = Math.abs(Math.sin(v));
      S.kulaklik = smoothstep(0, 0.4, s) * (1 - smoothstep(7, 7.4, s));
      Object.assign(h, {
        mutlu: s % 3.68 > 1.84 ? 1 : 0,
        by: 0.5 - z * 0.9,
        egim: Math.sin(v) * 0.11,
        bx: Math.sin(v) * 0.4,
        esne: 0.93 + z * 0.1,
        agizEn: 8 + z * 2,
        agizK: 4.5,
        agizA: z * 5,
        gx: 0,
        gy: 0,
        yanak: 0.8,
      });
      for (let i = 0; i < 15; i++) {
        an(0.3 + i * 0.46, () => {
          if (i % 2) {
            m.spawn("note", i % 4 > 1 ? 70 : -70, 10, {
              vx: (i % 4 > 1 ? 1 : -1) * 10,
              vy: -26,
              g: 0,
              o: 1.5,
              r: 4,
            });
          }
        });
      }
    },
  },
};
