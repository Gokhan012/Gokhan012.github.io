// Temporary bridge to the drawing code that task 1.4 ports: phone screens, robot face, question demo.
// Nothing outside this file may read from legacy/.
import questions from "../../legacy/dene.js?raw";
import english from "../../legacy/en.js?raw";
import phone from "../../legacy/phone.js?raw";
import face from "../../legacy/robot-yuzu.js?raw";
import type { Language } from "../content/types";
import type { PhoneAppId } from "./contract";

export interface LegacyApp {
  id: PhoneAppId;
  page: "intro" | "about";
}

export interface LegacyPhone {
  canvas: HTMLCanvasElement;
  crew: HTMLCanvasElement;
  tap(x: number, y: number, dry?: boolean): boolean;
  tick(elapsed: number): number;
  redraw(): void;
  to(page: "home" | "intro" | "about", id?: string): void;
  home(): void;
  open(): boolean;
  app(): PhoneAppId | null;
  ids: PhoneAppId[];
}

export interface LegacyQuestions {
  Q: { q: string; a: string; b: string }[];
  draw(context: CanvasRenderingContext2D, question: number, time: number): void;
  son(question: number): number;
}

export interface LegacyFace {
  raf: number;
  nitelik: number;
  H: unknown;
  olcu(): void;
  durum(name: string): void;
  nesne(name: string): void;
  huy(name: string): void;
  uyandir(): void;
  bak(x: number, y: number): void;
  birak(): void;
  dokun(x: number, y: number): void;
  oksa(distance: number): void;
  kareHedefi(): number;
  adim(seconds: number): void;
  ciz(): void;
}

interface Bridge {
  LANG: Language;
  L(text: string): string;
  phoneOS(options: {
    logo: HTMLImageElement;
    calm: boolean;
    onChange(app: LegacyApp | null): void;
  }): LegacyPhone;
  DENE: LegacyQuestions;
  RobotYuzu: new (canvas: HTMLCanvasElement) => LegacyFace;
}

let bridge: Bridge | undefined;

export function legacy(): Bridge {
  if (!bridge) {
    const run = new Function(`${english}\n${face}\n${phone}\nself.phoneOS=phoneOS;\n${questions}`);
    run();
    bridge = window as unknown as Bridge;
  }
  return bridge;
}
