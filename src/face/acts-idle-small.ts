import { lerp, smoothstep, TAU } from "./math";
import type { ActDef } from "./types";

const speedUp = (def: ActDef, factor: number): ActDef => ({
  sure: def.sure / factor,
  f(s, h, S, an, m) {
    def.f(s * factor, h, S, (T, g) => an(T / factor, g), m);
  },
});

export const SMALL_IDLE_ACTS: Record<
  | "sikil"
  | "etraf"
  | "kasOyna"
  | "sisir"
  | "kokla"
  | "gerin"
  | "tempo"
  | "dilli"
  | "cene"
  | "seniGoster"
  | "tamamdir"
  | "gulmeTut"
  | "islik"
  | "durbun",
  ActDef
> = {
  islik: {
    sure: 3.4,
    f(s, h, _S, an, m) {
      Object.assign(h, {
        agizEn: 2.4,
        agizA: 2.6 + Math.sin(s * 12) * 0.6,
        agizK: 0.4,
        gx: 0.75,
        gy: -0.75,
        kasY: 3,
        egim: Math.sin(s * 3.8) * 0.07,
        bx: Math.sin(s * 3.8) * 0.25,
      });
      for (const T of [0.3, 0.8, 1.3, 2, 2.5]) {
        an(T, () => {
          m.spawn("note", 26, 27, { vx: 44, vy: -17, g: 0, o: 1.6, r: 4.4 });
        });
      }
    },
  },
  sikil: {
    sure: 5,
    f(s, h, _S, an, m) {
      const q = smoothstep(0, 0.8, s) * (1 - smoothstep(4.5, 5, s));
      Object.assign(h, {
        kapak: 0.42 * q,
        kasY: -3 * q,
        gx: s < 2.6 ? -0.7 : 0.7,
        gy: 0.45,
        agizEn: 7,
        agizK: -0.8,
        by: s < 1.1 ? -0.7 : 0.9 * q,
        egim: 0.08 * q,
        yanak: 0.2,
        parilti: 0.85,
      });
      if (s > 1.1 && s < 1.7) Object.assign(h, { agizEn: 3, agizA: 3 });
      an(1.1, () => {
        m.spawn("puff", 14, 31, { vx: 30, vy: 4, g: 0, o: 1, r: 4 });
      });
    },
  },
  durbun: speedUp(
    {
      sure: 3.6,
      f(s, h) {
        h.durbun = s < 3 ? 1 : 0;
        Object.assign(h, {
          gx: s < 1.6 ? -0.8 : 0.8,
          gy: -0.1,
          bx: s < 1.6 ? -0.8 : 0.8,
          kasG: s < 3 ? 0 : 1,
          agizEn: 4,
          agizK: 0.6,
        });
      },
    },
    1.15,
  ),
  dilli: {
    sure: 2,
    f(s, h) {
      Object.assign(h, {
        dil: s > 0.15 && s < 1.7 ? 1 : 0,
        kapakR: 1.12,
        kapak: 0.05,
        agizEn: 10,
        agizA: 5,
        agizK: 4,
        egim: 0.1 + Math.sin(s * 9) * 0.03,
        gx: 0,
        gy: 0,
      });
    },
  },
  tamamdir: {
    sure: 2.4,
    f(s, h, S, an, m) {
      S.eller = [
        {
          x: 78,
          y: 16 - (s > 0.4 && s < 0.9 ? 8 * Math.sin((s - 0.4) * TAU) : 0),
          d: 0.06,
          i: 1,
          poz: "basparmak",
          b: 1.2,
        },
      ];
      Object.assign(h, {
        gx: 0,
        gy: 0,
        kapakR: s > 0.6 && s < 1.7 ? 1.12 : 0,
        agizEn: 11,
        agizK: 5,
        agizA: 4,
        dis: 1,
        egim: 0.07,
        yanak: 0.8,
      });
      an(0.5, () => {
        m.spawn("star", 70, -14, { vx: 0, vy: 0, g: 0, o: 0.6, r: 6 });
      });
    },
  },
  seniGoster: {
    sure: 3.4,
    f(s, h, S, an, m) {
      const v = s > 0.35 && s < 1.5 ? Math.abs(Math.sin(((s - 0.35) * Math.PI) / 0.575)) : 0;
      const uz = smoothstep(1.5, 1.8, s);
      S.eller = [
        {
          ustte: 1,
          x: lerp(84 - v * 7, 80, uz),
          y: lerp(20, 30, uz),
          d: lerp(-0.62, 0.05, uz) + (s > 1.9 && s < 2.7 ? Math.sin((s - 1.9) * 15) * 0.12 : 0),
          i: 1,
          poz: s < 1.6 ? "iki" : "isaret",
          b: lerp(1, 1.32, uz),
        },
      ];
      Object.assign(h, {
        gx: 0,
        gy: 0,
        kapak: 0.26,
        kasFark: 6,
        kasA: 0.08,
        agizEn: 8,
        agizK: 1.2,
        boyut: lerp(1, 1.1, uz),
        egim: -0.05,
        parilti: 1.1,
      });
      if (s > 2.7) Object.assign(h, { kapak: 0, kapakR: 1.12, agizEn: 11, agizK: 5, agizA: 4, dis: 1 });
      an(1.75, () => {
        m.v.esne -= 1;
      });
    },
  },
  cene: {
    sure: 3.6,
    f(s, h, S, an, m) {
      S.eller = [
        {
          x: m.ox + 9 + Math.sin(s * 9) * 2.4,
          y: 46 + m.oy + Math.sin(s * 18) * 0.8,
          d: -0.45,
          i: 1,
          poz: "isaret",
          b: 0.95,
        },
      ];
      Object.assign(h, {
        gx: s < 1.8 ? -0.6 : 0.5,
        gy: -0.6,
        kasFark: 6,
        kapak: 0.14,
        agizEn: 5,
        agizK: -0.8,
        egim: -0.06,
        by: -0.35,
      });
      if (s > 2.7) {
        S.eller = [{ x: 76, y: 18, d: 0.05, i: 1, poz: "isaret", b: 1.15 }];
        Object.assign(h, {
          gx: 0,
          gy: 0,
          kapak: 0,
          kasFark: 0,
          kasY: 6,
          boy: 1.12,
          agizEn: 9,
          agizA: 6,
          agizK: 4,
          by: 0,
        });
      }
      an(2.75, () => {
        m.spawn("star", 76, -22, { vx: 0, vy: 0, g: 0, o: 0.6, r: 7 });
      });
    },
  },
  gulmeTut: {
    sure: 4,
    f(s, h, S, an, m) {
      const v = Math.sin(s * 26);
      if (s < 2.6) S.eller = [{ x: m.ox + 4, y: 35 + m.oy, d: -0.25, i: 1, b: 1.05 }];
      Object.assign(
        h,
        s < 2.6
          ? {
              gx: s < 1.3 ? 0.7 : -0.4,
              gy: -0.2,
              uyku: s > 1.5 && s < 2.2 ? 1 : 0,
              yanak: 1 + s * 0.4,
              kasA: -0.18,
              kasY: 3,
              agizG: 0,
              by: v * 0.05 * s,
            }
          : {
              mutlu: 1,
              agizEn: 13,
              agizA: 12,
              agizK: 5,
              dis: 1,
              yanak: 1.4,
              by: -0.45 * Math.abs(Math.sin(s * 9)),
              egim: Math.sin(s * 9) * 0.06,
            },
      );
      an(2.6, () => {
        m.v.esne += 2.6;
      });
    },
  },
  etraf: {
    sure: 3.4,
    f(s, h) {
      const k = s < 0.9 ? -0.9 : s < 1.7 ? -0.5 : s < 2.7 ? 0.9 : 0;
      h.gx = k;
      h.gy = s > 0.9 && s < 1.7 ? -0.6 : 0.05;
      h.bx = k * 0.6;
      h.egim = k * 0.05;
      h.kasFark = k > 0.5 ? 5 : 0;
      h.agizEn = 6;
      h.agizK = 1.4;
    },
  },
  kasOyna: {
    sure: 2.4,
    f(s, h) {
      const k = Math.floor(s / 0.24);
      Object.assign(
        h,
        s < 1.7
          ? { gx: 0, gy: 0, kasY: k % 2 ? -1 : 6, kasFark: k % 2 ? 7 : -7, kapak: 0.12, agizEn: 9, agizK: 3.4, egim: 0.05 }
          : { kasY: 4, agizEn: 11, agizK: 5, agizA: 4, dis: 1 },
      );
    },
  },
  sisir: {
    sure: 3.2,
    f(s, h, _S, an, m) {
      const q = smoothstep(0.1, 1.1, s) * (s < 2.1 ? 1 : 0);
      if (s < 2.1) {
        Object.assign(h, {
          yanak: 0.5 + 2.2 * q,
          agizEn: 3.4,
          agizK: -0.4,
          agizA: 0,
          en: 1 - 0.04 * q,
          boy: 1 - 0.1 * q,
          gx: Math.sin(s * 3) * 0.5,
          gy: -0.15,
          kasY: 2 + 3 * q,
          boyut: 1 + 0.04 * q,
        });
      } else {
        Object.assign(h, { yanak: 0.6, agizEn: 4, agizA: s < 2.35 ? 6 : 0, agizK: 3 });
      }
      an(2.1, () => {
        m.v.esne -= 1.6;
        for (let i = 0; i < 4; i++) {
          m.spawn("puff", (i - 1.5) * 3, 30, { vx: (i - 1.5) * 18, vy: 4 + (i % 2) * 5, g: 0, o: 0.8, r: 3 });
        }
      });
    },
  },
  kokla: {
    sure: 3.6,
    f(s, h) {
      const n = s < 1.9 ? Math.max(0, Math.sin(s * 13)) : 0;
      Object.assign(h, {
        gx: s < 1.9 ? 0.55 : -0.2,
        gy: -0.55,
        bx: s < 1.9 ? 0.35 : 0,
        by: -0.25 - n * 0.18,
        agizEn: 5 - n * 1.6,
        agizK: -0.6 + n * 2,
        kasY: 3 + n * 2,
        kasA: -0.05,
      });
      if (s > 2) Object.assign(h, { uyku: s < 3 ? 1 : 0, agizEn: 9, agizK: 5, yanak: 0.9, gy: 0, by: 0.2 });
    },
  },
  gerin: {
    sure: 3.6,
    f(s, h, S) {
      const q = smoothstep(0.1, 1.1, s) * (1 - smoothstep(2.1, 2.5, s));
      Object.assign(h, {
        esne: 1 + 0.13 * q,
        by: -0.5 * q,
        boy: 1 - 0.88 * q,
        kasY: 6 * q,
        agizEn: 7 + 3 * q,
        agizA: 7 * q,
        agizK: 2,
        egim: Math.sin(s * 2.6) * 0.07 * q,
      });
      if (s < 2.7) {
        S.eller = [-1, 1].map((i) => ({
          ustte: 1,
          x: i * (80 - 6 * q),
          y: lerp(60, -8, q) + Math.sin(s * 24) * 0.8 * q,
          d: -i * 0.25 * q,
          i,
        }));
      }
      if (s > 2.5) Object.assign(h, { agizEn: 9, agizK: 4.6, yanak: 0.8, uyku: s < 3.2 ? 1 : 0, by: 0.4 });
    },
  },
  tempo: {
    sure: 3.8,
    f(s, h, S) {
      const v = Math.sin((s * Math.PI) / 0.17);
      S.eller = [{ x: 68, y: 37 + Math.max(0, v) * -7, d: -0.35 + v * 0.05, i: 1 }];
      Object.assign(h, {
        gx: s < 2 ? -0.75 : 0.5,
        gy: s < 2 ? -0.5 : 0.6,
        egim: -0.05 + Math.max(0, v) * 0.02,
        agizEn: 5,
        agizK: 0,
        kasFark: 4,
        kapak: 0.12,
      });
    },
  },
};
