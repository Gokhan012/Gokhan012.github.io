import { slides } from "../../content/laptop-slides";
import type { CloseView, DriveKey, FetchItem, ItemState, PhoneAppId, Stop, WorkItem } from "../../scene/contract";
import type { PagePosition } from "./page-position";

export type DriveText =
  "start" | "toCan" | "toElma" | "toBardak" | "grabbed" | "next" | "all" | "blocked" | "returning";
export type BoardNews = "locked" | "unlocked" | "restarted" | "running";

/** What React shows of the first screen. It changes on events, never once per frame. */
export interface StageState {
  position: PagePosition;
  /** The chosen stop: its text shows at once. */
  goal: Stop;
  /** The stop the scene is at or moving to. */
  stop: Stop;
  autoplay: boolean;
  sound: boolean;
  /** Parts of the scene that have arrived, one light each. */
  parts: number;
  /** `rising`: the board's lights go on first, then the room. */
  scene: "loading" | "dark" | "rising" | "ready" | "failed";
  view: CloseView | null;
  app: { id: PhoneAppId; page: "intro" | "about" } | null;
  question: { index: number; answered: boolean } | null;
  project: WorkItem;
  /** Number of the animation in the face show. */
  animation: number;
  drive: { says: DriveText; busy: boolean; items: Readonly<Record<FetchItem, ItemState>> };
  keys: Readonly<Record<DriveKey, boolean>>;
  news: { text: BoardNews; shown: boolean } | null;
  boxLocked: boolean;
  /** The face demo: engine loaded, and the item the visitor asked for. */
  faceReady: boolean;
  wanted: FetchItem | null;
}

const [first] = slides;
if (!first) throw new Error("There are no slides");

export const initialState: StageState = {
  position: { atTop: true, untouched: true, under: "stage", stageGone: false, section: -1 },
  goal: 0,
  stop: 0,
  autoplay: true,
  sound: false,
  parts: 0,
  scene: "loading",
  view: null,
  app: null,
  question: null,
  project: { title: first.title, summary: first.summary },
  animation: 0,
  drive: { says: "start", busy: false, items: { can: "floor", elma: "floor", bardak: "floor" } },
  keys: { forward: false, back: false, left: false, right: false },
  news: null,
  boxLocked: false,
  faceReady: false,
  wanted: null,
};
