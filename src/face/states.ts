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
  an: TriggerFn,
): void {
  if (host.state === "searching") {
    const q = s % 6.6;
    const y = q < 2.6 ? -1 : q < 5.4 ? 1 : 0;
    const k = q < 2.6 ? q : q - 2.6;
    if (y) {
      h.bx = y * 1.7 * smoothstep(0, 0.5, k);
      h.egim = y * 0.11;
      h.gx = y * (k < 1.1 ? 0.95 : 0.5);
      const gySteps = [0.1, 0.55, 0.3, 0.6];
      h.gy = gySteps[Math.floor(k / 0.4) % 4] ?? 0.1;
      if (k > 1.7 && k < 2.4) {
        h.gx = 0;
        h.gy = 0.1;
        h.egim = Math.sin(k * 17) * 0.09;
        h.kapak = 0.24;
        h.kapakR = 0;
        h.kasFark = 0;
        h.agizK = -2;
      }
    } else {
      h.gx = Math.sin(q * 5) * 0.5;
      h.kapak = 0;
      h.kapakR = 0;
      h.boy = 1.06;
      h.kasY = 4;
    }
    h.mercek = y > 0 && k < 1.7 ? 1 : 0;
    if (h.mercek) {
      h.kapakR = 0;
      h.kapak = 0.3;
      h.kasFark = 9;
    }
    return;
  }

  if (host.state === "found") {
    if (host.variant === 1) {
      if (s < 0.55) Object.assign(h, { gx: -0.8, bx: -0.7, parilti: 1, agizA: 0, yansi: 0 });
      else if (s < 1.1) Object.assign(h, { boy: 1.26, kasY: 8, agizEn: 4, agizA: 6, boyut: 1.05 });
      an(0.55, () => {
        host.v.by -= 11 * host.power;
        host.burst("star", 9, 0, 0, 170);
      });
      return;
    }
    if (host.variant === 2) {
      if (s < 1.3) {
        Object.assign(h, {
          agizEn: 4.5,
          agizA: 7,
          kasY: 8,
          boyut: lerp(1, 1.14, smoothstep(0, 1.1, s)),
        });
      }
      an(1.3, () => {
        host.v.esne += 2.2 * host.power;
        host.burst("star", 9, 0, 0, 170);
      });
      return;
    }
    h.dis = 1;
    if (s > 0.35 && s < 2.6) {
      S.eller = [{ x: 84 + Math.sin(s * 9) * 3, y: 28, d: 0.55, i: 1, poz: "isaret", b: 1.1 }];
    }
    if (s < 0.5) h.boyut = 1.1;
    an(0.16, () => {
      host.v.by -= 9 * host.power;
      host.burst("star", 9, 0, 0, 170);
    });
    return;
  }

  if (host.state === "sleeping") {
    h.boy = 1 + 0.05 * Math.sin(s * 1.7);
    h.by = 0.5 + 0.18 * Math.sin(s * 1.7);
    if (host.variant === 1) S.balonB = 2.5 + 4.5 * (0.5 + 0.5 * Math.sin(s * 1.7));
    if (host.variant === 2) {
      h.agizA = 2.4 + 2 * Math.sin(s * 1.7);
      h.agizEn = 4.4;
      h.egim = 0.12;
    }
    if (s > (host.zNext || 0.8)) {
      host.zNext = s + 1.3;
      host.spawn("z", 44, -20, { vx: 9, vy: -10, o: 2.4 });
    }
  }
}
