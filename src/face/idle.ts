import { DANCE_ACTS } from "./acts-dance";
import { LARGE_IDLE_ACTS } from "./acts-idle-large";
import { SMALL_IDLE_ACTS } from "./acts-idle-small";
import { SHOW_ACTS } from "./acts-show";
import { isWinter } from "./math";
import type { ActDef, InternalActId } from "./types";

export const ALL_ACTS: Record<InternalActId, ActDef> = {
  ...DANCE_ACTS,
  ...SHOW_ACTS,
  ...SMALL_IDLE_ACTS,
  ...LARGE_IDLE_ACTS,
};

export interface IdlePickerState {
  recent: InternalActId[];
  smallCount: number;
}

export function pickIdleAct(
  picker: IdlePickerState,
  idleSeconds: number,
  mood: number,
  variant: number,
  now: Date,
  random: () => number,
): InternalActId {
  const hour = now.getHours();
  const winter = isWinter(now.getMonth());
  if (idleSeconds > 45 && random() < 0.22 && !picker.recent.slice(-3).includes("bored")) {
    picker.recent.push("bored");
    return "bored";
  }

  const small = picker.smallCount < 2 + (variant % 2);
  picker.smallCount = small ? picker.smallCount + 1 : 0;

  const weights: readonly (readonly [InternalActId, number])[] = small
    ? [
        ["lookAround", 3],
        ["browDance", 1],
        ["puffCheeks", 1.4],
        ["sniff", 1.4],
        ["stretch", hour < 11 ? 3 : 1],
        ["beat", idleSeconds > 25 ? 2 : 1],
        ["yawn", hour >= 22 || hour < 8 ? 3 : 0.6],
        ["tongueOut", 0.4],
        ["chinRest", 1.2],
        ["pointAtYou", 0.2],
        ["thumbsUp", 0.4],
      ]
    : [
        ["whistle", 1],
        ["fly", 1],
        ["binoculars", 0.8],
        ["music", 1 + mood],
        ["doze", hour >= 22 || hour < 8 ? 3 : idleSeconds > 70 ? 2 : 0.5],
        ["bubblegum", 1.2],
        ["butterfly", winter ? 0.4 : 1.4],
        ["juggle", 1.1],
        ["read", hour >= 18 ? 1.8 : 1],
        ["daydream", 1.3],
        ["robotDance", 0.4],
        ["disco", 0.4 + mood],
        ["waltz", hour >= 17 ? 0.7 : 0.2],
        ["folkDance", 0.5 + mood],
        ["dance", 1 + mood * 1.5],
        ["snowflake", winter ? 1.8 : 0],
        ["rain", 0.9],
        ["dust", 0.5],
        ["cat", 0.4],
        ["heart", 0.2],
        ["holdLaugh", 0.8],
        ["clap", mood > 0.3 ? 1 : 0.3],
      ];

  const available = weights.filter(([id, w]) => w > 0 && !picker.recent.includes(id));
  const total = available.reduce((sum, [, w]) => sum + w, 0);
  let pick = random() * total;
  let chosen: InternalActId = available[0]?.[0] ?? "lookAround";
  for (const [id, w] of available) {
    pick -= w;
    if (pick <= 0) {
      chosen = id;
      break;
    }
  }
  picker.recent.push(chosen);
  if (picker.recent.length > 7) picker.recent.shift();
  return chosen;
}
