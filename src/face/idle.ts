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
  if (idleSeconds > 45 && random() < 0.22 && !picker.recent.slice(-3).includes("sikil")) {
    picker.recent.push("sikil");
    return "sikil";
  }

  const small = picker.smallCount < 2 + (variant % 2);
  picker.smallCount = small ? picker.smallCount + 1 : 0;

  const weights: readonly (readonly [InternalActId, number])[] = small
    ? [
        ["etraf", 3],
        ["kasOyna", 1],
        ["sisir", 1.4],
        ["kokla", 1.4],
        ["gerin", hour < 11 ? 3 : 1],
        ["tempo", idleSeconds > 25 ? 2 : 1],
        ["esne", hour >= 22 || hour < 8 ? 3 : 0.6],
        ["dilli", 0.4],
        ["cene", 1.2],
        ["seniGoster", 0.2],
        ["tamamdir", 0.4],
      ]
    : [
        ["islik", 1],
        ["sinek", 1],
        ["durbun", 0.8],
        ["muzik", 1 + mood],
        ["uyukla", hour >= 22 || hour < 8 ? 3 : idleSeconds > 70 ? 2 : 0.5],
        ["sakiz", 1.2],
        ["kelebek", winter ? 0.4 : 1.4],
        ["jonglor", 1.1],
        ["oku", hour >= 18 ? 1.8 : 1],
        ["hayal", 1.3],
        ["dansRobot", 0.4],
        ["dansDisko", 0.4 + mood],
        ["dansVals", hour >= 17 ? 0.7 : 0.2],
        ["dansHalay", 0.5 + mood],
        ["dans", 1 + mood * 1.5],
        ["kar", winter ? 1.8 : 0],
        ["yagmur", 0.9],
        ["tozal", 0.5],
        ["kedi", 0.4],
        ["kalpYap", 0.2],
        ["gulmeTut", 0.8],
        ["alkis", mood > 0.3 ? 1 : 0.3],
      ];

  const available = weights.filter(([id, w]) => w > 0 && !picker.recent.includes(id));
  const total = available.reduce((sum, [, w]) => sum + w, 0);
  let pick = random() * total;
  let chosen: InternalActId = available[0]?.[0] ?? "etraf";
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
