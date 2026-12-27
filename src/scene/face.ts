import type { FaceScreen, FetchItem, Motion } from "./contract";
import { legacy, type LegacyFace } from "./legacy";

/** The animations shown one after the other while the face is close: name, engine command, seconds. */
const SHOW = [
  ["Selam veriyor", "tanidik", 4],
  ["Disko dansı", "dansDisko", 7],
  ["Kahve içiyor", "kahve", 5.6],
  ["Kolayı buldu", "=buldu", 3.6],
  ["Jonglörlük yapıyor", "jonglor", 6.6],
  ["Kalp yapıyor", "kalpYap", 3.8],
  ["Sakız patlatıyor", "sakiz", 6],
  ["Arıyor", "=ariyor", 4],
  ["Kelebek konuyor", "kelebek", 7.4],
  ["Alkışlıyor", "alkis", 3.6],
  ["Robot dansı", "dansRobot", 6.8],
  ["Kar tanesi yakalıyor", "kar", 6],
  ["Esniyor", "esne", 2.8],
  ["Uyuyor", "=uyku", 4],
] as const;

const DRAWN_ITEM: Record<FetchItem, string> = { can: "kutu", elma: "elma", bardak: "bardak" };

/** The robot's face: one canvas, seen on the robot, on the laptop and in the page. */
export class RobotFace implements FaceScreen {
  readonly canvas: HTMLCanvasElement;
  frame = 0;
  private readonly engine: LegacyFace;
  private last = 0;
  private act = 0;
  private actEnd = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.engine = new (legacy().RobotYuzu)(canvas);
    cancelAnimationFrame(this.engine.raf);
    this.engine.nitelik = 1.5;
    this.engine.olcu();
    this.engine.durum("bekliyor");
  }

  /** Moves and draws the face, but only while somebody can see it. */
  step(now: number, motion: Motion, seenInPage: boolean) {
    const { from, to, progress } = motion;
    const moving = progress < 1 && from !== to;
    const onRobot = to === 2 || (from === 2 && progress < 1);
    const turnedAway = moving && (to === 2 ? progress < 0.78 : progress > 0.55);
    if (!seenInPage && (!onRobot || turnedAway)) {
      this.last = now;
      return;
    }
    const elapsed = now - this.last;
    if (elapsed < 1000 / Math.min(this.engine.kareHedefi(), moving ? 24 : 99) - 3) return;
    this.last = now;
    const seconds = Math.min(0.1, elapsed / 1000);
    const steps = Math.ceil(seconds / 0.034);
    for (let i = 0; i < steps; i++) this.engine.adim(seconds / steps);
    this.engine.ciz();
    this.frame++;
  }

  /** Plays animation `index` of the show and returns its number and name. */
  play(index: number, now: number) {
    this.act = (index + SHOW.length) % SHOW.length;
    const [name, command, seconds] = SHOW[this.act] ?? SHOW[0];
    this.actEnd = now + seconds * 1000 + 250;
    this.engine.H = null;
    if (command.startsWith("=")) {
      if (command === "=buldu") this.engine.nesne("kutu");
      this.engine.durum(command.slice(1));
    } else {
      this.engine.durum("bekliyor");
      this.engine.uyandir();
      this.engine.huy(command);
    }
    return { index: this.act, total: SHOW.length, name };
  }

  playNext(now: number, direction: 1 | -1 = 1) {
    return this.play(this.act + direction, now);
  }

  showEnded(now: number) {
    return now > this.actEnd;
  }

  calm() {
    this.engine.H = null;
    this.engine.durum("bekliyor");
    this.engine.uyandir();
  }

  found(item: FetchItem, restart = true) {
    if (restart) this.engine.H = null;
    this.engine.nesne(DRAWN_ITEM[item]);
    this.engine.durum("buldu");
  }

  search() {
    this.engine.H = null;
    this.engine.durum("ariyor");
  }

  clap() {
    this.engine.huy("alkis");
  }
}
