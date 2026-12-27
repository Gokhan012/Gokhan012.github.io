import type { CloseView, Stop } from "./contract";
import { mix, span } from "./math";

/** A camera position: angles, the point it looks at and the size it has to show, in millimetres. */
export interface View {
  yaw: number;
  pitch: number;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
}

/** The best angle of each machine, and the size of the soft shadow under it. */
export const views: readonly (View & { shadow: readonly [number, number] })[] = [
  { yaw: -0.36, pitch: 0.24, x: -1, y: 37, z: 0, width: 50, height: 37, shadow: [118, 66] },
  { yaw: -0.36, pitch: 0.13, x: 0, y: 84, z: 0, width: 56, height: 92, shadow: [110, 60] },
  { yaw: 0.62, pitch: 0.24, x: 0, y: 152, z: 0, width: 268, height: 200, shadow: [470, 540] },
  { yaw: -0.16, pitch: 0.4, x: 115, y: 88, z: -10, width: 300, height: 166, shadow: [760, 470] },
];

export const stopOf: Record<CloseView, Stop> = { phone: 1, face: 2, laptop: 3, drive: 2, speaker: 3 };

const closeViews: Record<CloseView, (wide: boolean) => View> = {
  phone: () => ({ yaw: 0, pitch: 0.09, x: 0, y: 84, z: 0, width: 44, height: 92 }),
  face: () => ({ yaw: 0, pitch: -0.06, x: 0, y: 93, z: 194, width: 95, height: 52 }),
  laptop: (wide) => ({ yaw: 0, pitch: 0.3, x: 0, y: 141, z: -124, width: wide ? 186 : 172, height: 114 }),
  drive: (wide) => ({ yaw: 0.6, pitch: 0.44, x: 16, y: wide ? 52 : 130, z: 10, width: wide ? 430 : 330, height: 270 }),
  speaker: (wide) => ({ yaw: -0.42, pitch: 0.1, x: 309, y: 48, z: -34, width: wide ? 118 : 108, height: 64 }),
};

/** How far the camera has gone into a close view: 0 not at all, 1 completely. */
export interface Zoom {
  view: CloseView;
  share: number;
}

export function viewAt(stop: Stop): View & { shadow: readonly [number, number] } {
  const view = views[stop];
  if (!view) throw new Error(`There is no stop ${stop}`);
  return view;
}

/** Writes the view of a stop, moved towards the open close view, into `out`. */
export function zoomedView(out: View, stop: Stop, zoom: Zoom, wide: boolean) {
  const base = viewAt(stop);
  const share = stopOf[zoom.view] === stop ? zoom.share : 0;
  const close = share > 0 ? closeViews[zoom.view](wide) : base;
  mixViews(out, base, close, share);
}

export function mixViews(out: View, a: View, b: View, share: number) {
  out.yaw = mix(a.yaw, b.yaw, share);
  out.pitch = mix(a.pitch, b.pitch, share);
  out.x = mix(a.x, b.x, share);
  out.y = mix(a.y, b.y, share);
  out.z = mix(a.z, b.z, share);
  out.width = mix(a.width, b.width, share);
  out.height = mix(a.height, b.height, share);
}

/** Neighbouring stops have a real transition. "assemble" 0-1, "dock" 1-2, "drive-off" 2-3, "clear-table" 3-0. */
export type TransitionKind = "assemble" | "dock" | "drive-off" | "clear-table";

export function transitionOf(from: Stop, to: Stop): TransitionKind | undefined {
  if (from === to) return undefined;
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  if (low === 0 && high === 1) return "assemble";
  if (low === 1 && high === 2) return "dock";
  if (low === 2 && high === 3) return "drive-off";
  if (low === 0 && high === 3) return "clear-table";
  return undefined;
}

/** True when the transition runs in the direction of the story: board, phone, robot, laptop, board. */
export const isForward = (from: Stop, to: Stop) => (from + 1) % 4 === to;

const CAMERA_TIMES: Record<TransitionKind, readonly [start: number, end: number]> = {
  assemble: [0.05, 0.52],
  dock: [0.12, 0.68],
  "drive-off": [0.16, 0.66],
  "clear-table": [0.2, 0.74],
};

/** How far the camera is on its way at `progress` of a move. */
export function cameraShare(from: Stop, to: Stop, progress: number) {
  const kind = transitionOf(from, to);
  if (!kind) return from === to ? 1 : progress < 0.5 ? 0 : 1;
  const [start, end] = CAMERA_TIMES[kind];
  return isForward(from, to) ? span(progress, start, end) : 1 - span(1 - progress, start, end);
}
