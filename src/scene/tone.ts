import type { Motion } from "./contract";
import { clamp, smooth } from "./math";

type Rgb = readonly [number, number, number];

/** Colour of the ground around each stop; the page takes the same colour. */
export const groundsByDay: readonly Rgb[] = [
  [13, 28, 25],
  [38, 17, 13],
  [17, 28, 46],
  [240, 240, 236],
];
export const groundsByNight: readonly Rgb[] = [
  [9, 16, 14],
  [22, 11, 9],
  [9, 14, 25],
  [17, 20, 28],
];

export interface Tone {
  background: string;
  ink: string;
  accent: string;
}

/** Page colours for a moment of the scene. They switch once per transition, so text never fades through grey. */
export function toneOf({ from, to, progress }: Motion, night: boolean): Tone {
  const stop = smooth(clamp((progress - 0.15) / 0.6)) > 0.5 ? to : from;
  const ground = (night ? groundsByNight : groundsByDay)[stop] ?? [0, 0, 0];
  const bright = stop === 3 && !night;
  return {
    background: `rgb(${ground.join(",")})`,
    ink: bright ? "#14201e" : "#fff",
    accent: bright ? "#c98a10" : "#f0c26a",
  };
}
