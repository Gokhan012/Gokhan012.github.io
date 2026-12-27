import type { FaceState } from "./contract";
import { lerp, smoothstep } from "./math";
import type { Overlay, ParticleExtra, ParticleKind, Pose, TriggerFn } from "./types";

export interface StateSceneHost {
  readonly state: FaceState;
  readonly variant: number;
  readonly power: number;
  readonly v: Pose;
  zNext: number;
  spawn(kind: ParticleKind, x: number, y: number, extra?: ParticleExtra): void;
  burst(kind: ParticleKind, count: number, x: number, y: number, spread: number): void;
}

export function runStateScene(
  host: StateSceneHost,
  s: number,
  h: Pose,
  S: Overlay,
  at: TriggerFn,
): void {
  if (host.state === "searching") {
    const q = s % 6.6;
    const y = q < 2.6 ? -1 : q < 5.4 ? 1 : 0;
    const k = q < 2.6 ? q : q - 2.6;
    if (y) {
      h.headX = y * 1.7 * smoothstep(0, 0.5, k);
      h.tilt = y * 0.11;
      h.gazeX = y * (k < 1.1 ? 0.95 : 0.5);
      const gySteps = [0.1, 0.55, 0.3, 0.6];
      h.gazeY = gySteps[Math.floor(k / 0.4) % 4] ?? 0.1;
      if (k > 1.7 && k < 2.4) {
        h.gazeX = 0;
        h.gazeY = 0.1;
        h.tilt = Math.sin(k * 17) * 0.09;
        h.lid = 0.24;
        h.lidRight = 0;
        h.browDiff = 0;
        h.mouthCurve = -2;
      }
    } else {
      h.gazeX = Math.sin(q * 5) * 0.5;
      h.lid = 0;
      h.lidRight = 0;
      h.eyeHeight = 1.06;
      h.browY = 4;
    }
    h.magnifier = y > 0 && k < 1.7 ? 1 : 0;
    if (h.magnifier) {
      h.lidRight = 0;
      h.lid = 0.3;
      h.browDiff = 9;
    }
    return;
  }

  if (host.state === "found") {
    if (host.variant === 1) {
      if (s < 0.55) Object.assign(h, { gazeX: -0.8, headX: -0.7, shine: 1, mouthOpen: 0, reflect: 0 });
      else if (s < 1.1) Object.assign(h, { eyeHeight: 1.26, browY: 8, mouthWidth: 4, mouthOpen: 6, scale: 1.05 });
      at(0.55, () => {
        host.v.headY -= 11 * host.power;
        host.burst("star", 9, 0, 0, 170);
      });
      return;
    }
    if (host.variant === 2) {
      if (s < 1.3) {
        Object.assign(h, {
          mouthWidth: 4.5,
          mouthOpen: 7,
          browY: 8,
          scale: lerp(1, 1.14, smoothstep(0, 1.1, s)),
        });
      }
      at(1.3, () => {
        host.v.stretch += 2.2 * host.power;
        host.burst("star", 9, 0, 0, 170);
      });
      return;
    }
    h.teeth = 1;
    if (s > 0.35 && s < 2.6) {
      S.hands = [{ x: 84 + Math.sin(s * 9) * 3, y: 28, rot: 0.55, side: 1, pose: "point", scale: 1.1 }];
    }
    if (s < 0.5) h.scale = 1.1;
    at(0.16, () => {
      host.v.headY -= 9 * host.power;
      host.burst("star", 9, 0, 0, 170);
    });
    return;
  }

  if (host.state === "sleeping") {
    h.eyeHeight = 1 + 0.05 * Math.sin(s * 1.7);
    h.headY = 0.5 + 0.18 * Math.sin(s * 1.7);
    if (host.variant === 1) S.thoughtBubble = 2.5 + 4.5 * (0.5 + 0.5 * Math.sin(s * 1.7));
    if (host.variant === 2) {
      h.mouthOpen = 2.4 + 2 * Math.sin(s * 1.7);
      h.mouthWidth = 4.4;
      h.tilt = 0.12;
    }
    if (s > (host.zNext || 0.8)) {
      host.zNext = s + 1.3;
      host.spawn("z", 44, -20, { vx: 9, vy: -10, life: 2.4 });
    }
  }
}
