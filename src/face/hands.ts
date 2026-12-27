import { fillEllipse, fillPath, lerp, strokePath } from "./math";
import { OUTLINE } from "./poses";
import type { HandPose, HandSpec } from "./types";

type FingerSegment = readonly [number, number, number, number];
type FingerSet = readonly [FingerSegment, FingerSegment, FingerSegment, FingerSegment, FingerSegment];

const CURLED: readonly [FingerSegment, FingerSegment, FingerSegment, FingerSegment] = [
  [-8, -4, -8, -6.6],
  [-2.7, -4.6, -2.7, -7.6],
  [2.7, -4.6, 2.7, -7.4],
  [8, -4, 8, -6],
];

const HAND_POSES: Record<Exclude<HandPose, "heart">, FingerSet> = {
  open: [
    [-7.6, -4, -12.5, -15.5],
    [-2.6, -4.6, -3.8, -20],
    [2.9, -4.6, 5.4, -19],
    [7.6, -3, 13, -12.5],
    [-8.6, 5, -18, -1.5],
  ],
  stop: [
    [-7.8, -4, -8.6, -17.5],
    [-2.6, -4.6, -2.9, -21.5],
    [2.7, -4.6, 3, -20.8],
    [7.9, -4, 8.8, -15.8],
    [-8.8, 5.5, -16.5, -2],
  ],
  fist: [...CURLED, [-9, 4, -1, 3]],
  thumb: [
    [-6, -2.5, -6, -3.4],
    [-2, -3, -2, -4],
    [3, -3, 3, -4],
    [7.4, -2.5, 7.4, -3.2],
    [-5.4, 1, -8.2, -19],
  ],
  point: [[-7, -4, -7, -24], CURLED[1], CURLED[2], CURLED[3], [-9, 4, -1, 3]],
  two: [[-7, -4, -10.5, -22.5], [-1, -4.6, 2, -24], CURLED[2], CURLED[3], [-9, 4, -1, 3]],
  three: [
    [-7, -4, -12, -20.5],
    [-1.4, -4.6, -1.4, -24.5],
    [4.4, -4.4, 9.4, -21],
    CURLED[3],
    [-9, 4, -1, 3],
  ],
};

const PALM_PATH = "M-11-3Q-11-8.6-6-8.6H6Q11-8.6 11-3V5Q10 14 0 14T-11 5z";

interface HandPathSpec {
  a?: string;
  p: readonly (readonly [string, number])[];
}

const HEART_HAND: HandPathSpec = {
  a: "M-3-3Q3-12 9-4T10 8Q4 15-2 11z",
  p: [
    ["M3-4Q2-19-8-19Q-14-18-16-12", 7],
    ["M0 8Q-7 12-15 17", 7],
  ],
};

function drawHandShape(c: CanvasRenderingContext2D, spec: HandPathSpec): void {
  if (spec.a) strokePath(c, OUTLINE, 4, spec.a);
  for (const [d, k] of spec.p) strokePath(c, OUTLINE, k + 4, d);
  if (spec.a) fillPath(c, "#f47b2a", spec.a);
  for (const [d, k] of spec.p) strokePath(c, "#f47b2a", k, d);
}

const isFingerPose = (pose: HandPose | undefined): pose is Exclude<HandPose, "heart"> =>
  pose !== undefined && pose !== "heart";

const isOpenPose = (pose: HandPose): number => (pose === "open" || pose === "stop" ? 1 : 0);

export function drawHand(c: CanvasRenderingContext2D, spec: HandSpec): void {
  const { x, y, rot, side, pose = "open", prevPose, poseMix = 1, scale = 1 } = spec;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(side * 1.25 * scale, 1.25 * scale);
  strokePath(c, OUTLINE, 13, "M0 14V80");
  strokePath(c, "#fff6e6", 9.5, "M0 14V80");

  const q0 = isFingerPose(prevPose) ? poseMix : 1;
  if (pose === "heart") {
    drawHandShape(c, HEART_HAND);
  } else {
    const bp = pose === "thumb" ? q0 : prevPose === "thumb" ? 1 - q0 : 0;
    const target = HAND_POSES[pose];
    const from = isFingerPose(prevPose) ? HAND_POSES[prevPose] : target;
    const q = isFingerPose(prevPose) ? poseMix * poseMix * (3 - 2 * poseMix) : 1;
    const fingers = target.map((f, n) => [
      lerp(from[n]?.[0] ?? f[0], f[0], q),
      lerp(from[n]?.[1] ?? f[1], f[1], q),
      lerp(from[n]?.[2] ?? f[2], f[2], q),
      lerp(from[n]?.[3] ?? f[3], f[3], q),
    ] as const);
    const openAmt = lerp(isOpenPose(prevPose ?? pose), isOpenPose(pose), q);
    const thumb = fingers[4];
    const thumbOver = thumb !== undefined && thumb[2] > -6 && thumb[3] > -6;

    const strokeFinger = (f: readonly [number, number, number, number], width: number, color: string) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(f[0], f[1]);
      c.lineTo(f[2] + 0.01, f[3]);
      c.stroke();
    };

    c.strokeStyle = OUTLINE;
    strokePath(c, OUTLINE, 4, PALM_PATH);
    for (const f of fingers) if (f !== thumb || !thumbOver) strokeFinger(f, 10.2, OUTLINE);
    fillPath(c, "#f47b2a", PALM_PATH);
    for (const f of fingers) if (f !== thumb || !thumbOver) strokeFinger(f, 6.4, "#f47b2a");

    if (openAmt > 0.05) {
      c.globalAlpha = openAmt;
      fillEllipse(c, "#ffa65e", 0, 4.4, 6, 5);
      c.globalAlpha = 1;
    }
    if (bp > 0.05 && thumb) {
      c.globalAlpha = bp;
      strokeFinger(thumb, 12.6, OUTLINE);
      strokeFinger(thumb, 8.6, "#f47b2a");
      fillPath(c, "#f47b2a", "M-9.6-1Q-3-7 4-6.6V6H-9.6z");
      for (const lineY of [-2.4, 2.2, 6.8]) {
        strokePath(c, "#b9500f", 1.5, `M${lineY > 5 ? 9.4 : 10.6} ${lineY}H1.6`);
      }
      c.globalAlpha = 1;
    }
    if (openAmt < 0.95 && bp < 0.5) {
      c.globalAlpha = 1 - openAmt;
      for (let n = 0; n < 3; n++) {
        const curr = fingers[n];
        const next = fingers[n + 1];
        if (curr && next && curr[3] > -10 && next[3] > -10) {
          const u = (curr[2] + next[2]) / 2;
          strokePath(c, "#b9500f", 1.3, `M${u.toFixed(1)}-8.4V-2.6`);
        }
      }
      if (thumbOver && thumb) {
        strokeFinger(thumb, 8.6, "#b9500f");
        strokeFinger(thumb, 6, "#f98f45");
      }
      c.globalAlpha = 1;
    }
  }
  c.restore();
}

const fingerSegment = (x: number, y: number, X: number, Y: number, k = 7.2): readonly [string, number] => [
  `M${x} ${y}L${X} ${Y}`,
  k,
];

export interface GripSpec {
  x: number;
  y: number;
  rot: number;
  scale: number;
  wide: number;
  bottom: number;
}

export function drawGripHand(c: CanvasRenderingContext2D, e: GripSpec, front: boolean): void {
  const w = e.wide * e.scale;
  c.save();
  c.translate(e.x, e.y + e.bottom * e.scale);
  c.rotate(Math.sin(e.rot || 0) * 0.6);
  c.scale(0.9, 0.9);
  if (!front) {
    strokePath(c, OUTLINE, 16, "M2 10L8 90");
    strokePath(c, "#fff6e6", 12, "M2 10L8 90");
    fillEllipse(c, OUTLINE, w * 0.55, 4, 11 + w * 0.12, 11);
    fillEllipse(c, "#f47b2a", w * 0.55, 4, 9 + w * 0.12, 9);
  } else {
    drawHandShape(c, {
      p: [
        fingerSegment(w + 4, -3, w - 3, -4, 5.8),
        fingerSegment(w + 4.6, 3, w - 3.6, 2.4, 5.8),
        fingerSegment(w + 3.4, 9, w - 3, 8.6, 5.8),
        fingerSegment(-w * 0.2, 12, -w + 1, 5, 6),
      ],
    });
  }
  c.restore();
}
