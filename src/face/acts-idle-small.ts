import { lerp, smoothstep, TAU } from "./math";
import type { ActDef } from "./types";

const speedUp = (def: ActDef, factor: number): ActDef => ({
  duration: def.duration / factor,
  run(s, h, S, at, m) {
    def.run(s * factor, h, S, (T, g) => at(T / factor, g), m);
  },
});

export const SMALL_IDLE_ACTS: Record<
  | "bored"
  | "lookAround"
  | "browDance"
  | "puffCheeks"
  | "sniff"
  | "stretch"
  | "beat"
  | "tongueOut"
  | "chinRest"
  | "pointAtYou"
  | "thumbsUp"
  | "holdLaugh"
  | "whistle"
  | "binoculars",
  ActDef
> = {
  whistle: {
    duration: 3.4,
    run(s, h, _S, at, m) {
      Object.assign(h, {
        mouthWidth: 2.4,
        mouthOpen: 2.6 + Math.sin(s * 12) * 0.6,
        mouthCurve: 0.4,
        gazeX: 0.75,
        gazeY: -0.75,
        browY: 3,
        tilt: Math.sin(s * 3.8) * 0.07,
        headX: Math.sin(s * 3.8) * 0.25,
      });
      for (const T of [0.3, 0.8, 1.3, 2, 2.5]) {
        at(T, () => {
          m.spawn("note", 26, 27, { vx: 44, vy: -17, gravity: 0, life: 1.6, r: 4.4 });
        });
      }
    },
  },
  bored: {
    duration: 5,
    run(s, h, _S, at, m) {
      const q = smoothstep(0, 0.8, s) * (1 - smoothstep(4.5, 5, s));
      Object.assign(h, {
        lid: 0.42 * q,
        browY: -3 * q,
        gazeX: s < 2.6 ? -0.7 : 0.7,
        gazeY: 0.45,
        mouthWidth: 7,
        mouthCurve: -0.8,
        headY: s < 1.1 ? -0.7 : 0.9 * q,
        tilt: 0.08 * q,
        cheek: 0.2,
        shine: 0.85,
      });
      if (s > 1.1 && s < 1.7) Object.assign(h, { mouthWidth: 3, mouthOpen: 3 });
      at(1.1, () => {
        m.spawn("puff", 14, 31, { vx: 30, vy: 4, gravity: 0, life: 1, r: 4 });
      });
    },
  },
  binoculars: speedUp(
    {
      duration: 3.6,
      run(s, h) {
        h.binoculars = s < 3 ? 1 : 0;
        Object.assign(h, {
          gazeX: s < 1.6 ? -0.8 : 0.8,
          gazeY: -0.1,
          headX: s < 1.6 ? -0.8 : 0.8,
          browVis: s < 3 ? 0 : 1,
          mouthWidth: 4,
          mouthCurve: 0.6,
        });
      },
    },
    1.15,
  ),
  tongueOut: {
    duration: 2,
    run(s, h) {
      Object.assign(h, {
        tongue: s > 0.15 && s < 1.7 ? 1 : 0,
        lidRight: 1.12,
        lid: 0.05,
        mouthWidth: 10,
        mouthOpen: 5,
        mouthCurve: 4,
        tilt: 0.1 + Math.sin(s * 9) * 0.03,
        gazeX: 0,
        gazeY: 0,
      });
    },
  },
  thumbsUp: {
    duration: 2.4,
    run(s, h, S, at, m) {
      S.hands = [
        {
          x: 78,
          y: 16 - (s > 0.4 && s < 0.9 ? 8 * Math.sin((s - 0.4) * TAU) : 0),
          rot: 0.06,
          side: 1,
          pose: "thumb",
          scale: 1.2,
        },
      ];
      Object.assign(h, {
        gazeX: 0,
        gazeY: 0,
        lidRight: s > 0.6 && s < 1.7 ? 1.12 : 0,
        mouthWidth: 11,
        mouthCurve: 5,
        mouthOpen: 4,
        teeth: 1,
        tilt: 0.07,
        cheek: 0.8,
      });
      at(0.5, () => {
        m.spawn("star", 70, -14, { vx: 0, vy: 0, gravity: 0, life: 0.6, r: 6 });
      });
    },
  },
  pointAtYou: {
    duration: 3.4,
    run(s, h, S, at, m) {
      const v = s > 0.35 && s < 1.5 ? Math.abs(Math.sin(((s - 0.35) * Math.PI) / 0.575)) : 0;
      const holdExtra = smoothstep(1.5, 1.8, s);
      S.hands = [
        {
          above: 1,
          x: lerp(84 - v * 7, 80, holdExtra),
          y: lerp(20, 30, holdExtra),
          rot: lerp(-0.62, 0.05, holdExtra) + (s > 1.9 && s < 2.7 ? Math.sin((s - 1.9) * 15) * 0.12 : 0),
          side: 1,
          pose: s < 1.6 ? "two" : "point",
          scale: lerp(1, 1.32, holdExtra),
        },
      ];
      Object.assign(h, {
        gazeX: 0,
        gazeY: 0,
        lid: 0.26,
        browDiff: 6,
        browAngle: 0.08,
        mouthWidth: 8,
        mouthCurve: 1.2,
        scale: lerp(1, 1.1, holdExtra),
        tilt: -0.05,
        shine: 1.1,
      });
      if (s > 2.7) Object.assign(h, { lid: 0, lidRight: 1.12, mouthWidth: 11, mouthCurve: 5, mouthOpen: 4, teeth: 1 });
      at(1.75, () => {
        m.v.stretch -= 1;
      });
    },
  },
  chinRest: {
    duration: 3.6,
    run(s, h, S, at, m) {
      S.hands = [
        {
          x: m.ox + 9 + Math.sin(s * 9) * 2.4,
          y: 46 + m.oy + Math.sin(s * 18) * 0.8,
          rot: -0.45,
          side: 1,
          pose: "point",
          scale: 0.95,
        },
      ];
      Object.assign(h, {
        gazeX: s < 1.8 ? -0.6 : 0.5,
        gazeY: -0.6,
        browDiff: 6,
        lid: 0.14,
        mouthWidth: 5,
        mouthCurve: -0.8,
        tilt: -0.06,
        headY: -0.35,
      });
      if (s > 2.7) {
        S.hands = [{ x: 76, y: 18, rot: 0.05, side: 1, pose: "point", scale: 1.15 }];
        Object.assign(h, {
          gazeX: 0,
          gazeY: 0,
          lid: 0,
          browDiff: 0,
          browY: 6,
          eyeHeight: 1.12,
          mouthWidth: 9,
          mouthOpen: 6,
          mouthCurve: 4,
          headY: 0,
        });
      }
      at(2.75, () => {
        m.spawn("star", 76, -22, { vx: 0, vy: 0, gravity: 0, life: 0.6, r: 7 });
      });
    },
  },
  holdLaugh: {
    duration: 4,
    run(s, h, S, at, m) {
      const v = Math.sin(s * 26);
      if (s < 2.6) S.hands = [{ x: m.ox + 4, y: 35 + m.oy, rot: -0.25, side: 1, scale: 1.05 }];
      Object.assign(
        h,
        s < 2.6
          ? {
              gazeX: s < 1.3 ? 0.7 : -0.4,
              gazeY: -0.2,
              sleep: s > 1.5 && s < 2.2 ? 1 : 0,
              cheek: 1 + s * 0.4,
              browAngle: -0.18,
              browY: 3,
              mouthVis: 0,
              headY: v * 0.05 * s,
            }
          : {
              happy: 1,
              mouthWidth: 13,
              mouthOpen: 12,
              mouthCurve: 5,
              teeth: 1,
              cheek: 1.4,
              headY: -0.45 * Math.abs(Math.sin(s * 9)),
              tilt: Math.sin(s * 9) * 0.06,
            },
      );
      at(2.6, () => {
        m.v.stretch += 2.6;
      });
    },
  },
  lookAround: {
    duration: 3.4,
    run(s, h) {
      const k = s < 0.9 ? -0.9 : s < 1.7 ? -0.5 : s < 2.7 ? 0.9 : 0;
      h.gazeX = k;
      h.gazeY = s > 0.9 && s < 1.7 ? -0.6 : 0.05;
      h.headX = k * 0.6;
      h.tilt = k * 0.05;
      h.browDiff = k > 0.5 ? 5 : 0;
      h.mouthWidth = 6;
      h.mouthCurve = 1.4;
    },
  },
  browDance: {
    duration: 2.4,
    run(s, h) {
      const k = Math.floor(s / 0.24);
      Object.assign(
        h,
        s < 1.7
          ? { gazeX: 0, gazeY: 0, browY: k % 2 ? -1 : 6, browDiff: k % 2 ? 7 : -7, lid: 0.12, mouthWidth: 9, mouthCurve: 3.4, tilt: 0.05 }
          : { browY: 4, mouthWidth: 11, mouthCurve: 5, mouthOpen: 4, teeth: 1 },
      );
    },
  },
  puffCheeks: {
    duration: 3.2,
    run(s, h, _S, at, m) {
      const q = smoothstep(0.1, 1.1, s) * (s < 2.1 ? 1 : 0);
      if (s < 2.1) {
        Object.assign(h, {
          cheek: 0.5 + 2.2 * q,
          mouthWidth: 3.4,
          mouthCurve: -0.4,
          mouthOpen: 0,
          eyeWidth: 1 - 0.04 * q,
          eyeHeight: 1 - 0.1 * q,
          gazeX: Math.sin(s * 3) * 0.5,
          gazeY: -0.15,
          browY: 2 + 3 * q,
          scale: 1 + 0.04 * q,
        });
      } else {
        Object.assign(h, { cheek: 0.6, mouthWidth: 4, mouthOpen: s < 2.35 ? 6 : 0, mouthCurve: 3 });
      }
      at(2.1, () => {
        m.v.stretch -= 1.6;
        for (let i = 0; i < 4; i++) {
          m.spawn("puff", (i - 1.5) * 3, 30, { vx: (i - 1.5) * 18, vy: 4 + (i % 2) * 5, gravity: 0, life: 0.8, r: 3 });
        }
      });
    },
  },
  sniff: {
    duration: 3.6,
    run(s, h) {
      const n = s < 1.9 ? Math.max(0, Math.sin(s * 13)) : 0;
      Object.assign(h, {
        gazeX: s < 1.9 ? 0.55 : -0.2,
        gazeY: -0.55,
        headX: s < 1.9 ? 0.35 : 0,
        headY: -0.25 - n * 0.18,
        mouthWidth: 5 - n * 1.6,
        mouthCurve: -0.6 + n * 2,
        browY: 3 + n * 2,
        browAngle: -0.05,
      });
      if (s > 2) Object.assign(h, { sleep: s < 3 ? 1 : 0, mouthWidth: 9, mouthCurve: 5, cheek: 0.9, gazeY: 0, headY: 0.2 });
    },
  },
  stretch: {
    duration: 3.6,
    run(s, h, S) {
      const q = smoothstep(0.1, 1.1, s) * (1 - smoothstep(2.1, 2.5, s));
      Object.assign(h, {
        stretch: 1 + 0.13 * q,
        headY: -0.5 * q,
        eyeHeight: 1 - 0.88 * q,
        browY: 6 * q,
        mouthWidth: 7 + 3 * q,
        mouthOpen: 7 * q,
        mouthCurve: 2,
        tilt: Math.sin(s * 2.6) * 0.07 * q,
      });
      if (s < 2.7) {
        S.hands = [-1, 1].map((i) => ({
          above: 1,
          x: i * (80 - 6 * q),
          y: lerp(60, -8, q) + Math.sin(s * 24) * 0.8 * q,
          rot: -i * 0.25 * q,
          side: i,
        }));
      }
      if (s > 2.5) Object.assign(h, { mouthWidth: 9, mouthCurve: 4.6, cheek: 0.8, sleep: s < 3.2 ? 1 : 0, headY: 0.4 });
    },
  },
  beat: {
    duration: 3.8,
    run(s, h, S) {
      const v = Math.sin((s * Math.PI) / 0.17);
      S.hands = [{ x: 68, y: 37 + Math.max(0, v) * -7, rot: -0.35 + v * 0.05, side: 1 }];
      Object.assign(h, {
        gazeX: s < 2 ? -0.75 : 0.5,
        gazeY: s < 2 ? -0.5 : 0.6,
        tilt: -0.05 + Math.max(0, v) * 0.02,
        mouthWidth: 5,
        mouthCurve: 0,
        browDiff: 4,
        lid: 0.12,
      });
    },
  },
};
