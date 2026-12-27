import type { FaceAct } from "./contract";
import { clamp, lerp, smoothstep } from "./math";
import { FIREWORKS } from "./props";
import type { ActDef, ActHost, InternalActId, Overlay, Pose, TriggerFn } from "./types";

const FINGER_POS: readonly [number, number] = [63, -20];

const firstButterfly = (s: number, h: Pose, S: Overlay, _an: TriggerFn, m: ActHost): void => {
  const kon = smoothstep(2.1, 2.9, s) * (1 - smoothstep(5.2, 5.6, s));
  const k = smoothstep(5.4, 7.2, s);
  let x = Math.sin(s * 1.5) * 66 + (1 - smoothstep(0, 1.2, s)) * -90;
  let y = -16 + Math.sin(s * 2.7) * 16;
  x = lerp(x, m.ox + 4, kon) + k * 150;
  y = lerp(y, m.oy - 1, kon) - k * 46;
  S.kelebek = { x, y, kon: kon > 0.98 };
  Object.assign(h, {
    gx: clamp(x / 62, -1, 1) * (1 - kon),
    gy: lerp(clamp((y + 7) / 36, -1, 1), 0.55, kon),
    sasi: kon * 0.95,
    kasY: 4 + kon * 3,
    parilti: 1.3,
    agizEn: lerp(7, 4, kon),
    agizK: 3,
    agizA: kon > 0.9 ? 1.6 : 0,
    yanak: 0.7,
  });
  if (s > 5.7) Object.assign(h, { agizEn: 10, agizK: 5, agizA: 3 });
  if (s > 6.6) Object.assign(h, { agizA: 0, agizK: 2, kasA: -0.14 });
};

export const SHOW_ACTS: Record<
  | "tanidik"
  | "kahve"
  | "jonglor"
  | "kalpYap"
  | "sakiz"
  | "kelebek"
  | "alkis"
  | "kar"
  | "esne"
  | "yilbasi"
  | "huysuz",
  ActDef
> = {
  esne: {
    sure: 2.6,
    f(s, h) {
      const q = Math.sin((Math.PI * s) / 2.6) ** 1.4;
      Object.assign(h, {
        agizEn: 5 + 4 * q,
        agizA: 15 * q,
        agizK: 1,
        kasY: 7 * q,
        boy: 1 - 0.8 * q,
        egim: -0.09 * q,
        by: -0.5 * q,
        yanak: 0.6,
        gx: 0,
        gy: 0,
      });
    },
  },
  huysuz: {
    sure: 5,
    f(s, h, _S, an, m) {
      Object.assign(h, {
        kapak: 0.3,
        aci: 0.28,
        kasA: 0.38,
        kasY: -4,
        agizEn: 5,
        agizK: -3.4,
        yanak: 1.3,
        gx: -0.85,
        gy: -0.1,
        bx: -0.5,
        egim: -0.08,
      });
      if (s > 2.2 && s < 2.8) h.gx = 0.1;
      an(0.12, () => {
        m.v.esne -= 2;
        m.spawn("puff", -30, 30, { vx: -30, vy: 2, g: 0, o: 0.9, r: 4 });
      });
    },
  },
  kalpYap: {
    sure: 3.6,
    f(s, h, S, an, m) {
      const q = smoothstep(0.1, 0.8, s);
      S.eller = [-1, 1].map((i) => ({
        x: i * lerp(58, 16, q),
        y: 34,
        d: i * (1 - q) * 0.5,
        i,
        poz: q > 0.5 ? "kalp" : "acik",
        b: 1.1,
      }));
      if (s < 3.2) {
        S.kalpQ = smoothstep(0.8, 1.1, s);
        S.kalpX = 0;
        S.kalpY = 31;
      }
      Object.assign(h, {
        gx: 0,
        gy: s < 0.9 ? 0.7 : 0,
        by: -0.75,
        boyut: 0.95,
        agizG: 0,
        mutlu: s > 1.6 ? 1 : 0,
        yanak: 1.5,
        parilti: 1.5,
      });
      an(1, () => {
        m.burst("heart", 5, 0, 12, 110);
      });
    },
  },
  alkis: {
    sure: 3.4,
    f(s, h, S, an, m) {
      const v = Math.abs(Math.sin((s * Math.PI) / 0.3));
      if (s < 2.9) {
        S.eller = [-1, 1].map((i) => ({
          x: i * (15 + v * 22),
          y: 37,
          d: -i * (0.35 - v * 0.2),
          i,
          poz: "dur",
          b: 1.05,
        }));
      }
      Object.assign(h, {
        gx: 0,
        gy: 0,
        mutlu: s > 0.5 ? 1 : 0,
        agizEn: 10,
        agizA: 7,
        agizK: 5,
        dis: 1,
        yanak: 1,
        by: -0.75 - v * 0.12,
      });
      for (let i = 1; i < 10; i++) {
        an(i * 0.3, () => {
          m.spawn("star", ((i % 3) - 1) * 16, 18, {
            vx: ((i % 3) - 1) * 30,
            vy: -20,
            g: 20,
            o: 0.4,
            r: 3.4,
          });
        });
      }
    },
  },
  yilbasi: {
    sure: 17,
    f(s, h, S, an, m) {
      const k = 10 - (s - 1);
      S.zemin = "#7568c4";
      if (s < 1) {
        Object.assign(h, { gy: -0.6, kasY: 6, agizEn: 9, agizA: 5, agizK: 4 });
      } else if (k > 0) {
        S.gozTur = "sayac";
        S.sayi = Math.ceil(k);
        h.gozD = 1;
        Object.assign(h, {
          gx: 0,
          gy: 0,
          kasY: k < 4 ? 6 : 2,
          agizEn: k < 4 ? 5 : 8,
          agizA: k < 4 && k % 1 > 0.7 ? 6 : 0,
          agizK: 3,
        });
        if (k % 1 > 0.88) h.esne = 1.07;
        if (k <= 3) {
          const poses = ["isaret", "iki", "uc"] as const;
          S.eller = [{ x: 86, y: 22, d: 0.06, i: 1, poz: poses[Math.ceil(k) - 1], b: 1.2 }];
        }
      } else {
        const q = -k;
        S.fisek = q;
        if (q < 2.6) {
          S.gozTur = "sayac";
          S.yil = m.newYear();
          h.gozD = 1;
        }
        Object.assign(h, {
          gx: 0,
          gy: -0.2,
          mutlu: q > 2.8 && q % 2.4 < 1.4 ? 1 : 0,
          parilti: 1.6,
          agizEn: 12,
          agizA: 10,
          agizK: 5,
          dis: 1,
          yanak: 1.2,
          kasY: 5,
          by: -0.3 * Math.abs(Math.sin(s * 6)),
        });
        S.eller = [-1, 1].map((i) => ({
          x: i * 86,
          y: 24 + Math.sin(s * 9 + i) * 8,
          d: i * 0.2 + Math.sin(s * 11) * 0.25,
          i,
          poz: q > 3.4 ? "basparmak" : "acik",
        }));
      }
      an(11, () => {
        m.v.esne += 3;
        m.burst("confetti", 36, 0, -30, 200);
      });
      for (const [T] of FIREWORKS) an(11 + T, () => undefined);
      an(13, () => {
        m.burst("confetti", 20, 0, -30, 200);
      });
    },
  },
  sakiz: {
    sure: 6,
    f(s, h, S, an, m) {
      if (s < 1.2) {
        Object.assign(h, { agizEn: 6 + Math.sin(s * 12) * 2, agizK: 1 + Math.sin(s * 12) * 2, gx: 0.3 });
      } else if (s < 3.7) {
        const q = smoothstep(1.2, 3.6, s) * (0.9 + 0.1 * Math.sin(s * 9));
        S.sakiz = 20 * q;
        Object.assign(h, {
          by: -0.75 * q,
          agizEn: 3,
          agizK: 0,
          gx: 0,
          gy: 0.55 + 0.3 * q,
          sasi: 0.75 * q,
          kasY: 3 + 4 * q,
          boy: 1 + 0.1 * q,
        });
      } else if (s < 4.9) {
        S.yapis = 1;
        Object.assign(h, {
          boy: s < 4 ? 0.1 : 1.15,
          kasY: s < 4 ? -3 : 6,
          parilti: 0.8,
          gx: 0,
          gy: 0.6,
          sasi: s > 4 ? 0.5 : 0,
          agizG: 0,
        });
      } else {
        Object.assign(h, { dil: s < 5.6 ? 1 : 0, agizEn: 10, agizA: 4, agizK: 4, yanak: 1.2, gx: 0, gy: 0 });
      }
      an(3.7, () => {
        m.v.esne -= 2;
        for (let i = 0; i < 8; i++) {
          m.spawn("gum", Math.cos(i * 0.785) * 14, 24 + Math.sin(i * 0.785) * 10, {
            vx: Math.cos(i * 0.785) * 46,
            vy: Math.sin(i * 0.785) * 34,
            g: 60,
            o: 0.6,
            r: 2.4,
          });
        }
        m.hit(0.6);
      });
    },
  },
  kelebek: {
    sure: 7.6,
    f(s, h, S, an, m) {
      if (!m.episode) {
        firstButterfly(s, h, S, an, m);
        return;
      }
      const pair = m.episode > 1;
      const kon = smoothstep(2.3, 3, s) * (1 - smoothstep(5.4, 5.8, s));
      const k = smoothstep(5.6, 7.3, s);
      const g = (1 - smoothstep(0, 1.2, s)) * -100;
      const x = lerp(Math.sin(s * 1.5) * 58 + g, FINGER_POS[0], kon) + k * 110;
      const y = lerp(-14 + Math.sin(s * 2.7) * 16, FINGER_POS[1] - 3, kon) - k * 46;
      S.kelebek = { x, y, kon: kon > 0.98 };
      if (s > 1.7) {
        S.eller = [
          {
            x: 70,
            y: 24,
            d: s > 5.8 ? Math.sin(s * 13) * 0.22 : 0.02,
            i: 1,
            poz: s > 5.8 ? "acik" : "isaret",
            b: 1.1,
          },
        ];
      }
      if (pair) {
        const q = smoothstep(2.8, 3.6, s) * (1 - smoothstep(5.6, 6, s));
        S.kelebek2 = {
          x: lerp(Math.sin(s * 1.5 - 0.7) * 62 + g * 1.2, m.ox - 2, q) + k * 150,
          y: lerp(-10 + Math.cos(s * 2.4) * 18, m.oy - 1, q) - k * 40,
          kon: q > 0.98,
          renk: "#ff8a5c",
        };
      }
      Object.assign(h, {
        gx: pair && s > 3.6 && s < 5.4 ? 0 : clamp(x / 66, -1, 1),
        gy: pair && s > 3.6 && s < 5.4 ? 0.5 : clamp((y + 7) / 36, -1, 1),
        sasi: pair && s > 3.6 && s < 5.4 ? 0.9 : 0,
        kasY: 4,
        parilti: 1.45,
        yanak: 1,
        agizEn: 10,
        agizK: 4.6,
        agizA: kon > 0.9 ? 0 : 4,
        dis: 1,
      });
      an(3.1, () => {
        m.burst("heart", 3, 56, -26, 20);
      });
    },
  },
  jonglor: {
    sure: 7,
    f(s, h, S, an, m) {
      const bit = 4.7;
      S.jong = s > 0.35 && s < bit ? 1 : 0;
      S.jongT = Math.min(s, bit);
      if (s < bit + 0.5) {
        S.eller = [-1, 1].map((i) => ({
          x: i * 46,
          y: (s < bit ? 40 : 46) + Math.sin(s * 8.4 + i) * (s < bit ? 3 : 0),
          d: i * 0.12,
          i,
        }));
      }
      if (s < bit) {
        Object.assign(h, {
          gx: Math.sin(s * 4.2) * 0.6,
          gy: -0.75,
          by: 0.35,
          boyut: 0.9,
          agizEn: 8,
          agizK: 3,
          dil: s > 1.5 ? 0.7 : 0,
          agizA: s > 1.5 ? 2 : 0,
          kasY: 4,
        });
      } else {
        const q = s - bit;
        S.sahneEsya = {
          ad: "apple",
          x: q < 0.35 ? 0 : (q - 0.35) * 70,
          y: q < 0.35 ? lerp(-88, -37, (q / 0.35) ** 2) : -37 - 40 * (q - 0.35) + 150 * (q - 0.35) ** 2,
          o: 1.2,
          d: q * 4,
        };
        Object.assign(
          h,
          q < 0.35
            ? { gy: -0.95, boy: 1.2, kasY: 7, agizEn: 4, agizA: 5 }
            : q < 0.9
              ? { boy: 0.1, kasA: 0.3, esne: 0.94, agizEn: 9, agizK: -1 }
              : { gx: 0.3, gy: 0, yanak: 1.4, agizEn: 10, agizK: 4.6, agizA: 4, dis: 1 },
        );
        if (q > 0.35 && q < 1.5) S.yildizlar = 1;
      }
      an(bit + 0.35, () => {
        m.v.esne -= 2.6;
        m.hit(1);
      });
    },
  },
  kar: {
    sure: 6,
    f(s, h, S, _an, m) {
      const x = Math.sin(s * 1.7) * 44 * (1 - smoothstep(2.4, 3.3, s)) + m.ox * smoothstep(2.4, 3.3, s);
      const y = lerp(-58, 30 + m.oy, s / 3.4);
      if (s < 3.4) S.tane = { x, y, d: s * 1.6 };
      if (s < 3.4) {
        Object.assign(h, {
          gx: clamp(x / 50, -1, 1),
          gy: clamp((y + 7) / 36, -1, 1),
          bx: clamp(x / 60, -0.7, 0.7),
          agizEn: 8,
          agizA: 6,
          dil: s > 1 ? 1 : 0,
          kasY: 5,
          parilti: 1.3,
        });
      } else if (s < 4.5) {
        h.bx = Math.sin(s * 70) * 0.05;
        Object.assign(h, { boy: 0.1, agizEn: 7, agizK: -0.4, buk: 1, kasA: -0.2, kasY: 3, yanak: 1.2 });
      } else {
        Object.assign(h, { agizEn: 11, agizK: 5, agizA: 5, dis: 1, parilti: 1.5, yanak: 1.2 });
      }
    },
  },
  kahve: {
    sure: 5.6,
    f(s, h, S, an, m) {
      const ic = smoothstep(1.3, 1.8, s) * (1 - smoothstep(2.8, 3.2, s));
      S.sahneEsya = {
        ad: "cup",
        x: lerp(54, 8, ic),
        y: lerp(lerp(80, 30, smoothstep(0, 0.6, s)), 27, ic) + (s > 4.9 ? (s - 4.9) * 90 : 0),
        o: 1.7,
        d: -0.5 * ic,
        tut: 1,
      };
      if (s < 3.2) {
        Object.assign(h, {
          kapak: 0.5,
          kasA: -0.15,
          agizEn: 6,
          agizK: -0.5,
          by: 0.4,
          egim: 0.06,
          gx: 0.4,
          gy: 0.5,
          uyku: ic > 0.6 ? 1 : 0,
        });
      } else {
        Object.assign(h, {
          boy: 1.18,
          en: 1.06,
          parilti: 1.55,
          kasY: 7,
          agizEn: 11,
          agizA: 6,
          agizK: 4.5,
          dis: 1,
          by: -0.3,
        });
      }
      an(3.25, () => {
        m.v.esne += 2.6;
        m.burst("star", 7, 0, 0, 160);
      });
      for (let i = 0; i < 6; i++) {
        an(0.7 + i * 0.35, () => {
          if (s < 3 && S.sahneEsya) {
            m.spawn("puff", S.sahneEsya.x, S.sahneEsya.y - 14, { vx: 1, vy: -10, g: 0, o: 1, r: 2.2 });
          }
        });
      }
    },
  },
  tanidik: {
    sure: 4,
    f(s, h, S, an, m) {
      const q = smoothstep(0, 0.35, s) * (1 - smoothstep(3.4, 3.9, s));
      const v = s > 0.7 && s < 1.7 ? Math.abs(Math.sin((s - 0.7) * Math.PI * 2)) : 0;
      S.eller = [-1, 1].map((i) => ({
        x: i * (86 - v * 50),
        y: lerp(80, s < 1.8 ? 24 : 12, q) + (s > 1.9 && s < 2.5 ? -10 : 0),
        d: i * (0.1 - v * 0.3) + (s > 2.5 ? Math.sin(s * 12) * 0.3 : 0),
        i,
        poz: s > 0.55 && s < 1.8 ? "yumruk" : "acik",
      }));
      Object.assign(h, {
        gx: 0,
        gy: 0,
        agizEn: 11,
        agizA: 7,
        agizK: 5,
        dis: 1,
        kasY: 5,
        parilti: 1.4,
        yanak: 1,
        by: 0.45 - (s > 1.8 && s < 2.5 ? 1.2 * Math.sin(((s - 1.8) / 0.7) * Math.PI) : 0),
      });
      if (s > 2.7) Object.assign(h, { kapakR: 1.12, agizA: 4 });
      for (const T of [0.95, 1.45]) {
        an(T, () => {
          m.v.esne -= 1.3;
          m.spawn("star", 0, 20, { vx: 0, vy: 0, g: 0, o: 0.4, r: 8 });
        });
      }
    },
  },
};

export const PUBLIC_ACT_MAP: Record<FaceAct, InternalActId> = {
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
