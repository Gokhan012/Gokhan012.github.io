import type { Motion } from "../../scene/contract";
import type { SoundName } from "../site";

type Cue = readonly [progress: number, sound: SoundName];

/** What is heard at which moment of a transition. Backwards the same moments come in reverse order. */
const CUES: Partial<Record<string, readonly Cue[]>> = {
  "01": [
    [0.12, "cek"],
    [0.5, "tak"],
    [0.87, "tak"],
  ],
  "12": [[0.85, "tak"]],
  "23": [
    [0.56, "ac"],
    [0.81, "tik"],
  ],
  "30": [
    [0.17, "kapak"],
    [0.95, "tak"],
  ],
};
/** While the robot drives in or out. */
const MOTOR: Partial<Record<string, readonly [from: number, to: number]>> = { "12": [0.05, 0.72], "23": [0.02, 0.58] };

function passage({ from, to, progress }: Motion) {
  const forward = `${String(from)}${String(to)}`;
  if (CUES[forward]) return { name: forward, position: progress };
  const back = `${String(to)}${String(from)}`;
  return CUES[back] ? { name: back, position: 1 - progress } : undefined;
}

export class TransitionSounds {
  private name = "";
  private position = 0;
  private readonly play: (sound: SoundName) => void;

  constructor(play: (sound: SoundName) => void) {
    this.play = play;
  }

  step(motion: Motion) {
    const now = passage(motion);
    if (motion.progress < 1 && now) {
      if (this.name === now.name) this.pass(now.position);
      this.name = now.name;
      this.position = now.position;
    } else if (this.name) {
      this.pass(this.name === `${String(motion.from)}${String(motion.to)}` ? 1 : 0);
      this.name = "";
    }
  }

  private pass(position: number) {
    for (const [at, sound] of CUES[this.name] ?? []) {
      if (this.position < at !== position < at) this.play(sound);
    }
  }
}

/** Speed of the robot's motors during a transition, 0-1. */
export function motorSpeed(motion: Motion): number {
  const now = motion.progress < 1 ? passage(motion) : undefined;
  const drive = now && MOTOR[now.name];
  if (!drive || now.position <= drive[0] || now.position >= drive[1]) return 0;
  return 0.75 * Math.sqrt(Math.sin((Math.PI * (now.position - drive[0])) / (drive[1] - drive[0])));
}
