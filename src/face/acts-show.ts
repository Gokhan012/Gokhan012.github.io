import type { FaceAct } from "./contract";
import { clamp, lerp, smoothstep } from "./math";
import { FIREWORKS } from "./props";
import type { ActDef, ActHost, InternalActId, Overlay, Pose, TriggerFn } from "./types";

const FINGER_POS: readonly [number, number] = [63, -20];

const firstButterfly = (s: number, h: Pose, S: Overlay, _at: TriggerFn, m: ActHost): void => {
  const land = smoothstep(2.1, 2.9, s) * (1 - smoothstep(5.2, 5.6, s));
  const k = smoothstep(5.4, 7.2, s);
  let x = Math.sin(s * 1.5) * 66 + (1 - smoothstep(0, 1.2, s)) * -90;
  let y = -16 + Math.sin(s * 2.7) * 16;
  x = lerp(x, m.ox + 4, land) + k * 150;
  y = lerp(y, m.oy - 1, land) - k * 46;
  S.butterfly = { x, y, landed: land > 0.98 };
  Object.assign(h, {
    gazeX: clamp(x / 62, -1, 1) * (1 - land),
    gazeY: lerp(clamp((y + 7) / 36, -1, 1), 0.55, land),
    crossEye: land * 0.95,
    browY: 4 + land * 3,
    shine: 1.3,
    mouthWidth: lerp(7, 4, land),
    mouthCurve: 3,
    mouthOpen: land > 0.9 ? 1.6 : 0,
    cheek: 0.7,
  });
  if (s > 5.7) Object.assign(h, { mouthWidth: 10, mouthCurve: 5, mouthOpen: 3 });
  if (s > 6.6) Object.assign(h, { mouthOpen: 0, mouthCurve: 2, browAngle: -0.14 });
};

export const SHOW_ACTS: Record<
  | "greet"
  | "coffee"
  | "juggle"
  | "heart"
  | "bubblegum"
  | "butterfly"
  | "clap"
  | "snowflake"
  | "yawn"
  | "newYear"
  | "grumpy",
  ActDef
> = {
  yawn: {
    duration: 2.6,
    run(s, h) {
      const q = Math.sin((Math.PI * s) / 2.6) ** 1.4;
      Object.assign(h, {
        mouthWidth: 5 + 4 * q,
        mouthOpen: 15 * q,
        mouthCurve: 1,
        browY: 7 * q,
        eyeHeight: 1 - 0.8 * q,
        tilt: -0.09 * q,
        headY: -0.5 * q,
        cheek: 0.6,
        gazeX: 0,
        gazeY: 0,
      });
    },
  },
  grumpy: {
    duration: 5,
    run(s, h, _S, at, m) {
      Object.assign(h, {
        lid: 0.3,
        eyeAngle: 0.28,
        browAngle: 0.38,
        browY: -4,
        mouthWidth: 5,
        mouthCurve: -3.4,
        cheek: 1.3,
        gazeX: -0.85,
        gazeY: -0.1,
        headX: -0.5,
        tilt: -0.08,
      });
      if (s > 2.2 && s < 2.8) h.gazeX = 0.1;
      at(0.12, () => {
        m.v.stretch -= 2;
        m.spawn("puff", -30, 30, { vx: -30, vy: 2, gravity: 0, life: 0.9, r: 4 });
      });
    },
  },
  heart: {
    duration: 3.6,
    run(s, h, S, at, m) {
      const q = smoothstep(0.1, 0.8, s);
      S.hands = [-1, 1].map((i) => ({
        x: i * lerp(58, 16, q),
        y: 34,
        rot: i * (1 - q) * 0.5,
        side: i,
        pose: q > 0.5 ? "heart" : "open",
        scale: 1.1,
      }));
      if (s < 3.2) {
        S.heartVis = smoothstep(0.8, 1.1, s);
        S.heartX = 0;
        S.heartY = 31;
      }
      Object.assign(h, {
        gazeX: 0,
        gazeY: s < 0.9 ? 0.7 : 0,
        headY: -0.75,
        scale: 0.95,
        mouthVis: 0,
        happy: s > 1.6 ? 1 : 0,
        cheek: 1.5,
        shine: 1.5,
      });
      at(1, () => {
        m.burst("heart", 5, 0, 12, 110);
      });
    },
  },
  clap: {
    duration: 3.4,
    run(s, h, S, at, m) {
      const v = Math.abs(Math.sin((s * Math.PI) / 0.3));
      if (s < 2.9) {
        S.hands = [-1, 1].map((i) => ({
          x: i * (15 + v * 22),
          y: 37,
          rot: -i * (0.35 - v * 0.2),
          side: i,
          pose: "stop",
          scale: 1.05,
        }));
      }
      Object.assign(h, {
        gazeX: 0,
        gazeY: 0,
        happy: s > 0.5 ? 1 : 0,
        mouthWidth: 10,
        mouthOpen: 7,
        mouthCurve: 5,
        teeth: 1,
        cheek: 1,
        headY: -0.75 - v * 0.12,
      });
      for (let i = 1; i < 10; i++) {
        at(i * 0.3, () => {
          m.spawn("star", ((i % 3) - 1) * 16, 18, {
            vx: ((i % 3) - 1) * 30,
            vy: -20,
            gravity: 20,
            life: 0.4,
            r: 3.4,
          });
        });
      }
    },
  },
  newYear: {
    duration: 17,
    run(s, h, S, at, m) {
      const k = 10 - (s - 1);
      S.ground = "#7568c4";
      if (s < 1) {
        Object.assign(h, { gazeY: -0.6, browY: 6, mouthWidth: 9, mouthOpen: 5, mouthCurve: 4 });
      } else if (k > 0) {
        S.eyeMode = "counter";
        S.countdown = Math.ceil(k);
        h.eyeSpin = 1;
        Object.assign(h, {
          gazeX: 0,
          gazeY: 0,
          browY: k < 4 ? 6 : 2,
          mouthWidth: k < 4 ? 5 : 8,
          mouthOpen: k < 4 && k % 1 > 0.7 ? 6 : 0,
          mouthCurve: 3,
        });
        if (k % 1 > 0.88) h.stretch = 1.07;
        if (k <= 3) {
          const poses = ["point", "two", "three"] as const;
          S.hands = [{ x: 86, y: 22, rot: 0.06, side: 1, pose: poses[Math.ceil(k) - 1], scale: 1.2 }];
        }
      } else {
        const q = -k;
        S.fireworks = q;
        if (q < 2.6) {
          S.eyeMode = "counter";
          S.year = m.newYear();
          h.eyeSpin = 1;
        }
        Object.assign(h, {
          gazeX: 0,
          gazeY: -0.2,
          happy: q > 2.8 && q % 2.4 < 1.4 ? 1 : 0,
          shine: 1.6,
          mouthWidth: 12,
          mouthOpen: 10,
          mouthCurve: 5,
          teeth: 1,
          cheek: 1.2,
          browY: 5,
          headY: -0.3 * Math.abs(Math.sin(s * 6)),
        });
        S.hands = [-1, 1].map((i) => ({
          x: i * 86,
          y: 24 + Math.sin(s * 9 + i) * 8,
          rot: i * 0.2 + Math.sin(s * 11) * 0.25,
          side: i,
          pose: q > 3.4 ? "thumb" : "open",
        }));
      }
      at(11, () => {
        m.v.stretch += 3;
        m.burst("confetti", 36, 0, -30, 200);
      });
      for (const [T] of FIREWORKS) at(11 + T, () => undefined);
      at(13, () => {
        m.burst("confetti", 20, 0, -30, 200);
      });
    },
  },
  bubblegum: {
    duration: 6,
    run(s, h, S, at, m) {
      if (s < 1.2) {
        Object.assign(h, { mouthWidth: 6 + Math.sin(s * 12) * 2, mouthCurve: 1 + Math.sin(s * 12) * 2, gazeX: 0.3 });
      } else if (s < 3.7) {
        const q = smoothstep(1.2, 3.6, s) * (0.9 + 0.1 * Math.sin(s * 9));
        S.bubblegum = 20 * q;
        Object.assign(h, {
          headY: -0.75 * q,
          mouthWidth: 3,
          mouthCurve: 0,
          gazeX: 0,
          gazeY: 0.55 + 0.3 * q,
          crossEye: 0.75 * q,
          browY: 3 + 4 * q,
          eyeHeight: 1 + 0.1 * q,
        });
      } else if (s < 4.9) {
        S.gumSplat = 1;
        Object.assign(h, {
          eyeHeight: s < 4 ? 0.1 : 1.15,
          browY: s < 4 ? -3 : 6,
          shine: 0.8,
          gazeX: 0,
          gazeY: 0.6,
          crossEye: s > 4 ? 0.5 : 0,
          mouthVis: 0,
        });
      } else {
        Object.assign(h, { tongue: s < 5.6 ? 1 : 0, mouthWidth: 10, mouthOpen: 4, mouthCurve: 4, cheek: 1.2, gazeX: 0, gazeY: 0 });
      }
      at(3.7, () => {
        m.v.stretch -= 2;
        for (let i = 0; i < 8; i++) {
          m.spawn("gum", Math.cos(i * 0.785) * 14, 24 + Math.sin(i * 0.785) * 10, {
            vx: Math.cos(i * 0.785) * 46,
            vy: Math.sin(i * 0.785) * 34,
            gravity: 60,
            life: 0.6,
            r: 2.4,
          });
        }
        m.hit(0.6);
      });
    },
  },
  butterfly: {
    duration: 7.6,
    run(s, h, S, at, m) {
      if (!m.episode) {
        firstButterfly(s, h, S, at, m);
        return;
      }
      const pair = m.episode > 1;
      const land = smoothstep(2.3, 3, s) * (1 - smoothstep(5.4, 5.8, s));
      const k = smoothstep(5.6, 7.3, s);
      const g = (1 - smoothstep(0, 1.2, s)) * -100;
      const x = lerp(Math.sin(s * 1.5) * 58 + g, FINGER_POS[0], land) + k * 110;
      const y = lerp(-14 + Math.sin(s * 2.7) * 16, FINGER_POS[1] - 3, land) - k * 46;
      S.butterfly = { x, y, landed: land > 0.98 };
      if (s > 1.7) {
        S.hands = [
          {
            x: 70,
            y: 24,
            rot: s > 5.8 ? Math.sin(s * 13) * 0.22 : 0.02,
            side: 1,
            pose: s > 5.8 ? "open" : "point",
            scale: 1.1,
          },
        ];
      }
      if (pair) {
        const q = smoothstep(2.8, 3.6, s) * (1 - smoothstep(5.6, 6, s));
        S.butterfly2 = {
          x: lerp(Math.sin(s * 1.5 - 0.7) * 62 + g * 1.2, m.ox - 2, q) + k * 150,
          y: lerp(-10 + Math.cos(s * 2.4) * 18, m.oy - 1, q) - k * 40,
          landed: q > 0.98,
          color: "#ff8a5c",
        };
      }
      Object.assign(h, {
        gazeX: pair && s > 3.6 && s < 5.4 ? 0 : clamp(x / 66, -1, 1),
        gazeY: pair && s > 3.6 && s < 5.4 ? 0.5 : clamp((y + 7) / 36, -1, 1),
        crossEye: pair && s > 3.6 && s < 5.4 ? 0.9 : 0,
        browY: 4,
        shine: 1.45,
        cheek: 1,
        mouthWidth: 10,
        mouthCurve: 4.6,
        mouthOpen: land > 0.9 ? 0 : 4,
        teeth: 1,
      });
      at(3.1, () => {
        m.burst("heart", 3, 56, -26, 20);
      });
    },
  },
  juggle: {
    duration: 7,
    run(s, h, S, at, m) {
      const end = 4.7;
      S.juggle = s > 0.35 && s < end ? 1 : 0;
      S.juggleT = Math.min(s, end);
      if (s < end + 0.5) {
        S.hands = [-1, 1].map((i) => ({
          x: i * 46,
          y: (s < end ? 40 : 46) + Math.sin(s * 8.4 + i) * (s < end ? 3 : 0),
          rot: i * 0.12,
          side: i,
        }));
      }
      if (s < end) {
        Object.assign(h, {
          gazeX: Math.sin(s * 4.2) * 0.6,
          gazeY: -0.75,
          headY: 0.35,
          scale: 0.9,
          mouthWidth: 8,
          mouthCurve: 3,
          tongue: s > 1.5 ? 0.7 : 0,
          mouthOpen: s > 1.5 ? 2 : 0,
          browY: 4,
        });
      } else {
        const q = s - end;
        S.sceneItem = {
          item: "apple",
          x: q < 0.35 ? 0 : (q - 0.35) * 70,
          y: q < 0.35 ? lerp(-88, -37, (q / 0.35) ** 2) : -37 - 40 * (q - 0.35) + 150 * (q - 0.35) ** 2,
          scale: 1.2,
          rot: q * 4,
        };
        Object.assign(
          h,
          q < 0.35
            ? { gazeY: -0.95, eyeHeight: 1.2, browY: 7, mouthWidth: 4, mouthOpen: 5 }
            : q < 0.9
              ? { eyeHeight: 0.1, browAngle: 0.3, stretch: 0.94, mouthWidth: 9, mouthCurve: -1 }
              : { gazeX: 0.3, gazeY: 0, cheek: 1.4, mouthWidth: 10, mouthCurve: 4.6, mouthOpen: 4, teeth: 1 },
        );
        if (q > 0.35 && q < 1.5) S.stars = 1;
      }
      at(end + 0.35, () => {
        m.v.stretch -= 2.6;
        m.hit(1);
      });
    },
  },
  snowflake: {
    duration: 6,
    run(s, h, S, _at, m) {
      const x = Math.sin(s * 1.7) * 44 * (1 - smoothstep(2.4, 3.3, s)) + m.ox * smoothstep(2.4, 3.3, s);
      const y = lerp(-58, 30 + m.oy, s / 3.4);
      if (s < 3.4) S.snowflake = { x, y, rot: s * 1.6 };
      if (s < 3.4) {
        Object.assign(h, {
          gazeX: clamp(x / 50, -1, 1),
          gazeY: clamp((y + 7) / 36, -1, 1),
          headX: clamp(x / 60, -0.7, 0.7),
          mouthWidth: 8,
          mouthOpen: 6,
          tongue: s > 1 ? 1 : 0,
          browY: 5,
          shine: 1.3,
        });
      } else if (s < 4.5) {
        h.headX = Math.sin(s * 70) * 0.05;
        Object.assign(h, { eyeHeight: 0.1, mouthWidth: 7, mouthCurve: -0.4, quiver: 1, browAngle: -0.2, browY: 3, cheek: 1.2 });
      } else {
        Object.assign(h, { mouthWidth: 11, mouthCurve: 5, mouthOpen: 5, teeth: 1, shine: 1.5, cheek: 1.2 });
      }
    },
  },
  coffee: {
    duration: 5.6,
    run(s, h, S, at, m) {
      const sip = smoothstep(1.3, 1.8, s) * (1 - smoothstep(2.8, 3.2, s));
      S.sceneItem = {
        item: "cup",
        x: lerp(54, 8, sip),
        y: lerp(lerp(80, 30, smoothstep(0, 0.6, s)), 27, sip) + (s > 4.9 ? (s - 4.9) * 90 : 0),
        scale: 1.7,
        rot: -0.5 * sip,
        grip: 1,
      };
      if (s < 3.2) {
        Object.assign(h, {
          lid: 0.5,
          browAngle: -0.15,
          mouthWidth: 6,
          mouthCurve: -0.5,
          headY: 0.4,
          tilt: 0.06,
          gazeX: 0.4,
          gazeY: 0.5,
          sleep: sip > 0.6 ? 1 : 0,
        });
      } else {
        Object.assign(h, {
          eyeHeight: 1.18,
          eyeWidth: 1.06,
          shine: 1.55,
          browY: 7,
          mouthWidth: 11,
          mouthOpen: 6,
          mouthCurve: 4.5,
          teeth: 1,
          headY: -0.3,
        });
      }
      at(3.25, () => {
        m.v.stretch += 2.6;
        m.burst("star", 7, 0, 0, 160);
      });
      for (let i = 0; i < 6; i++) {
        at(0.7 + i * 0.35, () => {
          if (s < 3 && S.sceneItem) {
            m.spawn("puff", S.sceneItem.x, S.sceneItem.y - 14, { vx: 1, vy: -10, gravity: 0, life: 1, r: 2.2 });
          }
        });
      }
    },
  },
  greet: {
    duration: 4,
    run(s, h, S, at, m) {
      const q = smoothstep(0, 0.35, s) * (1 - smoothstep(3.4, 3.9, s));
      const v = s > 0.7 && s < 1.7 ? Math.abs(Math.sin((s - 0.7) * Math.PI * 2)) : 0;
      S.hands = [-1, 1].map((i) => ({
        x: i * (86 - v * 50),
        y: lerp(80, s < 1.8 ? 24 : 12, q) + (s > 1.9 && s < 2.5 ? -10 : 0),
        rot: i * (0.1 - v * 0.3) + (s > 2.5 ? Math.sin(s * 12) * 0.3 : 0),
        side: i,
        pose: s > 0.55 && s < 1.8 ? "fist" : "open",
      }));
      Object.assign(h, {
        gazeX: 0,
        gazeY: 0,
        mouthWidth: 11,
        mouthOpen: 7,
        mouthCurve: 5,
        teeth: 1,
        browY: 5,
        shine: 1.4,
        cheek: 1,
        headY: 0.45 - (s > 1.8 && s < 2.5 ? 1.2 * Math.sin(((s - 1.8) / 0.7) * Math.PI) : 0),
      });
      if (s > 2.7) Object.assign(h, { lidRight: 1.12, mouthOpen: 4 });
      for (const T of [0.95, 1.45]) {
        at(T, () => {
          m.v.stretch -= 1.3;
          m.spawn("star", 0, 20, { vx: 0, vy: 0, gravity: 0, life: 0.4, r: 8 });
        });
      }
    },
  },
};

export const PUBLIC_ACT_MAP: Record<FaceAct, InternalActId> = {
  greet: "greet",
  dance: "dance",
  disco: "disco",
  coffee: "coffee",
  juggle: "juggle",
  heart: "heart",
  bubblegum: "bubblegum",
  butterfly: "butterfly",
  clap: "clap",
  robotDance: "robotDance",
  snowflake: "snowflake",
  yawn: "yawn",
};
