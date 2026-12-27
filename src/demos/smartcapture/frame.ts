export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const INITIAL_FRAME: FrameRect = { x: 0.52, y: 0.2, w: 0.34, h: 0.5 };
export const MIN_FRAME_W = 0.16;
export const MIN_FRAME_H = 0.2;

/** Clamps frame dimensions and keeps it inside the [0, 1] x [0, 1] bounds. */
export function clampFrame(rect: FrameRect): FrameRect {
  const w = Math.min(1, Math.max(MIN_FRAME_W, rect.w));
  const h = Math.min(1, Math.max(MIN_FRAME_H, rect.h));
  const x = Math.min(1 - w, Math.max(0, rect.x));
  const y = Math.min(1 - h, Math.max(0, rect.y));
  return { x, y, w, h };
}

export function moveFrame(rect: FrameRect, dx: number, dy: number): FrameRect {
  return clampFrame({ ...rect, x: rect.x + dx, y: rect.y + dy });
}

export function resizeFrame(rect: FrameRect, dw: number, dh: number): FrameRect {
  return clampFrame({ ...rect, w: rect.w + dw, h: rect.h + dh });
}

/** Resizes from the bottom-right corner without shifting x/y past the right/bottom edge. */
export function resizeFrameFromCorner(rect: FrameRect, dw: number, dh: number): FrameRect {
  return clampFrame({
    ...rect,
    w: Math.min(1 - rect.x, rect.w + dw),
    h: Math.min(1 - rect.y, rect.h + dh),
  });
}

export interface CropRegion {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  width: number;
  height: number;
}

/** Maps a normalized selection frame on an object-fit: cover box into source image coordinates. */
export function computeCrop(
  rect: FrameRect,
  boxWidth: number,
  boxHeight: number,
  imgWidth: number,
  imgHeight: number,
): CropRegion {
  const scale = Math.max(boxWidth / imgWidth, boxHeight / imgHeight);
  const ox = (imgWidth - boxWidth / scale) / 2;
  const oy = (imgHeight - boxHeight / scale) / 2;
  const sw = (rect.w * boxWidth) / scale;
  const sh = (rect.h * boxHeight) / scale;
  return {
    sx: ox + (rect.x * boxWidth) / scale,
    sy: oy + (rect.y * boxHeight) / scale,
    sw,
    sh,
    width: Math.round(sw),
    height: Math.round(sh),
  };
}
