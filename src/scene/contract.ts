// The contract between the 3D scene and React. Only the conductor changes this file.
//
// The scene owns its canvas and every object in it. React owns the clock call, the texts around
// the canvas and all buttons. The scene never touches React state: it reports through SceneEvents,
// and only when something really changed, never once per frame.
import type { Language, Localized } from "../content/types";

/** 0 board, 1 phone, 2 robot, 3 laptop. */
export type Stop = 0 | 1 | 2 | 3;

/** Where the scene is: moving from one stop to another. `progress` 1 means it stands at `to`. */
export interface Motion {
  from: Stop;
  to: Stop;
  progress: number;
}

export type PhoneAppId = "crewup" | "kutu" | "robot";
export type FetchItem = "can" | "elma" | "bardak";
/** An item stands on the floor, hangs in the gripper, falls into the basket or lies there. */
export type ItemState = "floor" | "held" | "falling" | "basket";
export type DriveKey = "forward" | "back" | "left" | "right";
export type CloseView = "phone" | "face" | "laptop" | "drive" | "speaker";
export type BoardAction = "kilit" | "sifirla" | "program";

export interface WorkItem {
  title: Localized;
  summary: Localized;
}

export interface SceneEvents {
  /** Another project is shown on the laptop. */
  onProject(item: WorkItem, index: number, total: number): void;
  onCloseView(view: CloseView, open: boolean): void;
  /** The face was tapped again while it is close: show the next animation. */
  onFaceTap(): void;
  onPhoneApp(app: PhoneAppId | null, page: "home" | "intro" | "about"): void;
  /** `locked` is only meaningful for "kilit". */
  onBoard(action: BoardAction, locked: boolean): void;
  /** The sample question on the laptop; -1 when it is closed. */
  onQuestion(question: number, answered: boolean): void;
  onDrive(event: DriveEvent): void;
}

export type DriveEvent =
  | { type: "approaching" | "grabbed" | "done"; item?: FetchItem }
  | { type: "blocked" | "returning" | "ready" }
  /** What the robot's camera sees; undefined when nothing is in view. */
  | { type: "sees"; item?: FetchItem; distanceCm?: number };

/** The elements the scene draws into. React renders them once and never changes their content. */
export interface SceneElements {
  canvas: HTMLCanvasElement;
  /** Takes the pointer and keyboard input of the model. */
  pad: HTMLElement;
  /** Two labels with a line to the part they describe. */
  labels: readonly [HTMLElement, HTMLElement];
  lines: SVGSVGElement;
  hint: HTMLElement;
}

/** The canvas of the robot's face. The scene shows it on the robot and on the laptop, the page shows it in a demo. */
export interface FaceScreen {
  canvas: HTMLCanvasElement;
  /** Grows with every new drawing of the face. */
  readonly frame: number;
}

export interface SceneOptions {
  elements: SceneElements;
  face: FaceScreen;
  events: SceneEvents;
  language: Language;
  night: boolean;
  reducedMotion: boolean;
}

/** What the scene is doing; used by autoplay and by the tests. */
export interface SceneState {
  /** Something runs that autoplay must not interrupt. */
  busy: boolean;
  /** Finished passes of the refined image, 32 when it is complete. */
  refined: number;
  closeView: CloseView | null;
}

export interface SceneApi {
  /** The robot and the laptop are there too. Until then only the stops 0 and 1 can be shown. */
  readonly complete: Promise<void>;
  /** Draws one frame if anything changed. The caller owns the loop and stops it when nothing is visible. */
  render(motion: Motion, now: number): void;
  state(): SceneState;
  /** Marks the picture as outdated, for example after a resize. */
  wake(): void;
  setNight(night: boolean): void;
  setLanguage(language: Language): void;
  /** Lights the board up once, at the end of the opening. */
  welcome(): void;

  openCloseView(view: Exclude<CloseView, "phone">): void;
  closeCloseView(): void;
  openApp(app: PhoneAppId | null): void;
  /** Next (1) or previous (-1) project on the laptop. */
  stepProject(direction: 1 | -1): void;
  ask(question: number): void;
  board(action: BoardAction, locked?: boolean): void;
  /** Fetches one item, or everything that is still on the floor. */
  fetch(item?: FetchItem): void;
  items(): Readonly<Record<FetchItem, ItemState>>;
  drive(key: DriveKey, pressed: boolean): void;
  /** 0-1, for the motor sound. */
  driveSpeed(): number;
  /** For measurements: this moment as a moving picture, or as the picture it becomes when everything stops. */
  drawStill(settled: boolean, shadows: boolean, detail?: number): void;
  /** For tests: moving pictures with the hard shadows of `legacy/`. */
  plainShadows(plain: boolean, wide?: boolean): void;
  /** `pageGone`: the whole page is being left, not only this part of it. */
  dispose(pageGone?: boolean): void;
}
