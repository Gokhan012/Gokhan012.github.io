// Temporary bridge to the robot's face until task 1.4a is merged. Nothing outside this file may read from legacy/.
import face from "../../legacy/robot-yuzu.js?raw";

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

type FaceClass = new (canvas: HTMLCanvasElement) => LegacyFace;

let engine: FaceClass | undefined;

export function legacyFace(): FaceClass {
  if (!engine) {
    new Function(face)();
    engine = (window as unknown as { RobotYuzu: FaceClass }).RobotYuzu;
  }
  return engine;
}
