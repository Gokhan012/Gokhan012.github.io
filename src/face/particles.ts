import { CONFETTI_COLORS } from "./poses";
import type { Particle, ParticleExtra, ParticleKind } from "./types";

export function spawnParticle(
  list: Particle[],
  calm: boolean,
  random: () => number,
  kind: ParticleKind,
  x: number,
  y: number,
  extra: ParticleExtra = {},
): void {
  if (calm || list.length > 60) return;
  list.push({
    kind: kind,
    x,
    y,
    vx: (random() - 0.5) * 14,
    vy: -16 - random() * 24,
    r: 3 + random() * 4,
    rot: random() * 3,
    life: 1.1 + random() * 0.6,
    gravity: 14,
    ...extra,
  });
}

export function burstParticles(
  list: Particle[],
  calm: boolean,
  random: () => number,
  kind: ParticleKind,
  count: number,
  x: number,
  y: number,
  spread: number,
): void {
  for (let i = 0; i < count; i++) {
    spawnParticle(
      list,
      calm,
      random,
      kind,
      x + (random() - 0.5) * spread,
      y + (random() - 0.5) * 22,
      kind === "confetti"
        ? {
            color: CONFETTI_COLORS[i % 6],
            vy: -20 - random() * 45,
            vx: (random() - 0.5) * 50,
            gravity: 62,
            life: 2.2 + random(),
          }
        : {},
    );
  }
}

export function stepParticles(list: Particle[], dt: number): Particle[] {
  for (const q of list) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += (q.kind === "z" ? 0 : q.gravity) * dt;
    q.vx *= q.kind === "confetti" ? 1 - dt * 1.2 : 1;
    q.rot += dt * 2;
    q.life -= dt;
  }
  return list.filter((q) => q.life > 0);
}
