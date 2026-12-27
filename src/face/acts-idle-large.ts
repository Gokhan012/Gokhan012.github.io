import { clamp, lerp, smoothstep } from "./math";
import { dropPosition } from "./props";
import type { ActDef, ActHost, DrawItemId, Overlay, Pose, TriggerFn } from "./types";

const FINGER_POS: readonly [number, number] = [63, -20];

const speedUp = (def: ActDef, factor: number): ActDef => ({
  sure: def.sure / factor,
  f(s, h, S, an, m) {
    def.f(s * factor, h, S, (T, g) => an(T / factor, g), m);
  },
});

const firstFly = (s: number, h: Pose, S: Overlay, _an: TriggerFn, m: ActHost): void => {
  let x = Math.sin(s * 2.1) * 70;
  let y = -14 + Math.sin(s * 3.7) * 22;
  const g = 1 - smoothstep(0, 0.7, s);
  x -= g * 70;
  const kon = smoothstep(2, 2.5, s) * (1 - smoothstep(4, 4.3, s));
  x = lerp(x, m.ox, kon);
  y = lerp(y, m.oy + 8, kon);
  const k = smoothstep(4.3, 5.4, s);
  x += k * 150;
  y -= k * 50;
  S.sinek = { x, y, kon: kon > 0.98 };
  h.gx = clamp(x / 60, -1, 1) * (1 - kon);
  h.gy = lerp(clamp((y + 7) / 36, -1, 1), 0.75, kon);
  h.sasi = kon;
  h.kasY = 3;
  if (kon > 0.9) Object.assign(h, { agizEn: 4, agizK: -1, kasA: -0.2 });
  if (s > 3.7 && s < 4.3) {
    h.egim = Math.sin(s * 38) * 0.12;
    h.boy = 0.25;
    h.sasi = 0;
  }
  if (s > 4.6) Object.assign(h, { agizK: 4.5, yanak: 0.6 });
};

export const LARGE_IDLE_ACTS: Record<
  "sinek" | "uyukla" | "oku" | "hayal" | "yagmur" | "tozal" | "kedi",
  ActDef
> = {
  sinek: {
    sure: 5.6,
    f(s, h, S, an, m) {
      if (!m.episode) {
        firstFly(s, h, S, an, m);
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
        const gec = k ? smoothstep(V[k - 1] ?? 0, (V[k - 1] ?? 0) + 0.22, s) : 1;
        const A = Y[Math.max(0, k - 1)] ?? [0, 0];
        const B = Y[k] ?? [0, 0];
        let x = lerp(A[0], B[0], k ? gec : 1) + Math.sin(s * 9) * 5;
        const y = lerp(A[1], B[1], k ? gec : 1) + Math.cos(s * 11) * 4;
        if (!k) x -= (1 - smoothstep(0, 0.7, s)) * 80;
        S.sinek = { x, y, kon: false };
        const T = V.find((q) => s > q - 0.5 && s < q + 0.3);
        if (T !== undefined && s < 4.2) {
          const q = smoothstep(T - 0.5, T - 0.06, s);
          const o = Y[V.indexOf(T)] ?? [0, 0];
          S.eller = [-1, 1].map((i) => ({
            ustte: 1,
            x: o[0] + i * lerp(40, 8, q > 0.6 ? (q - 0.6) / 0.4 : 0),
            y: o[1] + 26,
            d: -i * 0.15,
            i,
            poz: "dur",
            b: 0.95,
          }));
        }
        Object.assign(h, {
          gx: clamp(x / 60, -1, 1),
          gy: clamp((y + 7) / 36, -1, 1),
          kasA: 0.26,
          aci: 0.14,
          kapak: 0.14,
          kasY: -2,
          agizEn: 6,
          agizK: -1.6,
        });
        if (s > 4.4) Object.assign(h, { gx: 0.9, gy: -0.4, kasA: 0.36, yanak: 1.3, agizEn: 5, agizK: -3 });
        V.forEach((time, idx) =>
          an(time, () => {
            const pt = Y[idx] ?? [0, 0];
            m.spawn("star", pt[0], pt[1] + 6, { vx: 0, vy: 0, g: 0, o: 0.35, r: 6 });
          }),
        );
        return;
      }
      if (m.episode === 2) {
        const kon = smoothstep(1.4, 2, s) * (1 - smoothstep(4.4, 4.8, s));
        const k = smoothstep(4.6, 5.6, s);
        const x = lerp(Math.sin(s * 2.1) * 60 - (1 - smoothstep(0, 0.7, s)) * 70, m.ox, kon) + k * 150;
        const y = lerp(-20 + Math.sin(s * 3.7) * 16, m.oy + 8, kon) - k * 50;
        S.sinek = { x, y, kon: kon > 0.98 };
        Object.assign(h, {
          gx: clamp(x / 60, -1, 1) * (1 - kon),
          gy: lerp(clamp((y + 7) / 36, -1, 1), 0.75, kon),
          sasi: kon,
          kasY: 3,
          kasFark: s < 2.6 ? 6 : 0,
          agizEn: s < 2.8 ? 5 : 9,
          agizK: s < 2.8 ? -0.6 : 4,
          yanak: s > 2.8 ? 0.9 : 0.4,
          parilti: s > 2.8 ? 1.3 : 1,
        });
        an(4.7, () => {
          m.spawn("heart", m.ox + 14, -10);
        });
        return;
      }
      const kon = smoothstep(1.9, 2.4, s) * (1 - smoothstep(4.5, 4.9, s));
      const k = smoothstep(4.7, 5.6, s);
      const a = s * 4.2;
      const x =
        lerp(s < 0.6 ? lerp(130, 58, smoothstep(0, 0.6, s)) : 50 + Math.cos(a) * 30, FINGER_POS[0], kon) +
        k * 90;
      const y = lerp(-14 + Math.sin(a) * 22, FINGER_POS[1], kon) - k * 50;
      S.sinek = { x, y, kon: kon > 0.98, suslu: 1 };
      if (s > 1.2) {
        S.eller = [
          {
            x: 70,
            y: 24,
            d: Math.sin(s * 3) * 0.02 + (s > 4.8 ? Math.sin(s * 14) * 0.25 : 0),
            i: 1,
            poz: s > 4.8 ? "acik" : "isaret",
            b: 1.1,
          },
        ];
      }
      Object.assign(h, {
        gx: 0.8,
        gy: clamp((y + 7) / 36, -1, 1),
        bx: 0.15,
        yanak: 1,
        parilti: 1.4,
        kasY: 4,
        agizEn: 11,
        agizK: 5,
        agizA: s < 1.4 || s > 4.7 ? 6 : 0,
        dis: 1,
        egim: kon > 0.9 ? Math.sin(s * 5) * 0.05 : 0.03,
      });
      an(2.5, () => {
        m.burst("heart", 3, 58, -26, 20);
      });
    },
  },
  uyukla: {
    sure: 6.4,
    f(s, h, S, an, m) {
      const q = smoothstep(0, 2.6, s) - 0.55 * smoothstep(1.2, 1.35, s) * (1 - smoothstep(1.5, 2.2, s));
      if (s < 4) {
        Object.assign(h, {
          kapak: 0.2 + 0.5 * q,
          uyku: s > 2.7 ? 1 : 0,
          by: 1.5 * q,
          egim: 0.13 * q,
          gx: 0,
          gy: 0.5 * q,
          agizEn: 4.4,
          agizK: 0.8,
          agizA: s > 3 ? 2 + Math.sin(s * 3) * 1.4 : 0,
          kasY: -2 * q,
        });
        if (s > 3) S.balonB = 6 * smoothstep(3, 3.9, s);
      } else if (s < 4.8) {
        Object.assign(h, { boy: 1.24, parilti: 0.6, kasY: 8, agizEn: 4, agizA: 5, by: -0.5 });
      } else {
        Object.assign(h, { gx: s < 5.4 ? -0.8 : 0.7, gy: 0, yanak: 1.4, kasA: -0.15, agizEn: 7, agizK: 2.6 });
      }
      an(4, () => {
        m.v.by -= 13;
      });
    },
  },
  oku: speedUp(
    {
      sure: 8,
      f(s, h, S) {
        const q = smoothstep(0, 0.6, s) * (1 - smoothstep(7.3, 7.8, s));
        S.acikKitap = { q, cevir: s % 2.6 < 0.45 ? (s % 2.6) / 0.45 : 0 };
        S.numara = q > 0.5 ? 1 : 0;
        const k = (s * 0.75) % 1;
        Object.assign(h, { gy: 0.9, gx: k * 1.3 - 0.65, kapak: 0.16, by: -0.55, agizEn: 5, agizK: 1.6 });
        if (s > 3.6 && s < 4.7) Object.assign(h, { boy: 1.18, kasY: 7, agizEn: 4, agizA: 5, kapak: 0 });
        if (s > 5.4 && s < 6.8) {
          Object.assign(h, { mutlu: 1, agizEn: 10, agizA: 5, agizK: 5, by: -0.6 - 0.25 * Math.abs(Math.sin(s * 9)) });
        }
      },
    },
    1.25,
  ),
  hayal: speedUp(
    {
      sure: 7.4,
      f(s, h, S, an, m) {
        const items: readonly DrawItemId[] = ["teddy", "ball", "apple", "book", "banana"];
        const k = Math.floor((s - 0.6) / 1.5);
        const u = s - 0.6 - k * 1.5;
        h.balon = s > 0.2 && s < 6.8 ? 1 : 0;
        if (k >= 0 && k < 4) {
          S.balonAd = items[(k + m.daydreamOffset) % 5];
          S.balonEsya = smoothstep(0, 0.25, u) * (1 - smoothstep(1.25, 1.5, u));
        } else {
          S.balonEsya = 1e-3;
        }
        Object.assign(h, {
          gx: 0.8,
          gy: -0.6,
          bx: -0.9,
          kapak: 0.14,
          parilti: 1.35,
          agizEn: 8,
          agizK: 3.6,
          yanak: 0.9,
          egim: 0.08 + Math.sin(s * 1.2) * 0.03,
        });
        if (s > 6.8) Object.assign(h, { gx: 0, gy: 0, bx: 0, kapak: 0, kasY: 4 });
        an(0.3, () => {
          m.daydreamOffset = Math.floor(m.random() * 5);
        });
        an(6.8, () => {
          m.burst("star", 4, 60, -14, 30);
        });
      },
    },
    1.2,
  ),
  yagmur: speedUp(
    {
      sure: 7,
      f(s, h, S) {
        S.damla = s < 6.4 ? 1 : 0;
        S.damlaT = s;
        const u = dropPosition(2, s);
        const w = dropPosition(4, s);
        Object.assign(h, { gx: clamp(u.x / 62, -1, 1), gy: clamp((u.y + 7) / 38, -1, 1), agizEn: 5, agizK: 1, kasY: 3 });
        if (s > 3 && s < 4.6) {
          Object.assign(h, { gx: clamp(w.x / 62, -1, 1), gy: clamp((w.y + 7) / 38, -1, 1), kasFark: 5 });
        }
        if (s > 5.7) Object.assign(h, { gx: 0, gy: 0, agizEn: 9, agizK: 4.4, kasY: 5, dis: 0 });
      },
    },
    1.3,
  ),
  tozal: {
    sure: 4.8,
    f(s, h, S, an, m) {
      const x = Math.sin(s * 3.2) * 74;
      if (s < 3.3) {
        S.toz = {
          x,
          y: -16 + Math.sin(s * 6.4) * 10 + 80 * (1 - smoothstep(0, 0.4, s)) + 90 * smoothstep(2.9, 3.3, s),
          d: Math.cos(s * 3.2) * 0.5,
        };
      }
      Object.assign(h, { gx: x / 90, gy: -0.3, agizEn: 7, agizK: 3, kasY: 3 });
      if (s > 3.1 && s < 3.75) Object.assign(h, { kapak: 0.4, kasA: -0.3, kasY: 6, agizEn: 6, agizA: 6, by: -0.7, gx: 0 });
      else if (s >= 3.75 && s < 4.15) Object.assign(h, { boy: 0.08, by: 1.1, agizEn: 10, agizA: 6, kasA: 0.3 });
      else if (s >= 4.15) Object.assign(h, { gx: 0, yanak: 1.3, agizEn: 6, agizK: 3 });
      for (let i = 0; i < 8; i++) {
        an(0.4 + i * 0.33, () => {
          m.spawn("puff", Math.sin((0.4 + i * 0.33) * 3.2) * 74, -14, {
            vx: (m.random() - 0.5) * 14,
            vy: -4,
            g: 6,
            o: 1,
            r: 2.6,
          });
        });
      }
      an(3.75, () => {
        m.v.by += 10;
        m.hit(0.9);
        for (let i = 0; i < 8; i++) {
          m.spawn("puff", (i - 3.5) * 3, 27 + ((i * 7) % 5), {
            vx: (i - 3.5) * 24,
            vy: ((i * 5) % 7) * 4 - 6,
            g: 0,
            o: 0.5 + (i % 3) * 0.15,
            r: 2 + (i % 3),
          });
        }
      });
    },
  },
  kedi: {
    sure: 7,
    f(s, h, S, an, m) {
      const x =
        s < 2.8
          ? lerp(-m.halfWidth - 26, 10, s / 2.8)
          : s < 4.8
            ? 10
            : lerp(10, m.halfWidth + 30, (s - 4.8) / 2.2);
      const dur = s >= 2.8 && s < 4.8;
      S.kedi = { x, y: 41, dur, s };
      Object.assign(h, {
        gx: clamp(x / 75, -1, 1),
        gy: 0.85,
        bx: clamp(x / 120, -0.7, 0.7),
        by: dur ? 0.3 : -0.25,
        agizEn: 6,
        agizK: 3,
        kasY: 4,
        parilti: 1.2,
      });
      if (s < 1) Object.assign(h, { boy: 1.18, agizA: 4, agizEn: 4, kasY: 7 });
      if (dur) Object.assign(h, { mutlu: s > 3.3 ? 1 : 0, yanak: 1.3, agizEn: 8, agizK: 5 });
      an(3.4, () => {
        m.burst("heart", 4, 10, 8, 60);
      });
      if (m.episode && S.kedi) {
        S.kedi.yavru = Math.min(3, m.episode);
        if (s > 0.2 && s < 1.4) Object.assign(h, { agizEn: 11, agizA: 6, dis: 1, parilti: 1.5 });
        an(4.1, () => {
          m.burst("heart", 3, -14, 14, 50);
        });
      }
    },
  },
};
