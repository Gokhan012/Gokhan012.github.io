export const TAU = Math.PI * 2;
export type Rgb = [number, number, number];
export type TimeOfDay = "morning" | "day" | "evening" | "night";

export const clamp = (x: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, x));

export const lerp = (a: number, b: number, q: number): number => a + (b - a) * q;

export const smoothstep = (a: number, b: number, s: number): number => {
  const q = clamp((s - a) / (b - a), 0, 1);
  return q * q * (3 - 2 * q);
};

export const hexToRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

export const rgba = (c: readonly [number, number, number], a = 1): string =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

export const timeOfDay = (hour: number): TimeOfDay =>
  hour >= 6 && hour < 10
    ? "morning"
    : hour >= 10 && hour < 17
      ? "day"
      : hour >= 17 && hour < 20
        ? "evening"
        : "night";

export const isWinter = (month: number): boolean => month === 11 || month === 0 || month === 1;

export const nextNewYear = (date: Date): number =>
  date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();

export interface FrameRateInput {
  t: number;
  state: string;
  stateStart: number;
  actId: string | null;
  isSlowAct: boolean;
  transitionStart: number | null;
  shake: number;
  love: number;
  emotionStrength: number;
  hasLookTarget: boolean;
  blinkT: readonly [number, number];
  nextBlink: number;
  hasActiveParticle: boolean;
  hasLayers: boolean;
}

/** Picks 15, 30 or 60 fps depending on whether the face is actively animating. */
export function computeFrameRate(input: FrameRateInput): number {
  const { t, state, stateStart, actId, isSlowAct, transitionStart } = input;
  const active =
    (actId !== null && !isSlowAct) ||
    (transitionStart !== null && t - transitionStart < 0.6) ||
    t - stateStart < 1.2 ||
    input.shake > 0 ||
    input.love > 0 ||
    input.emotionStrength > 0.7 ||
    input.hasLookTarget ||
    (t - Math.max(input.blinkT[0], input.blinkT[1]) < 0.35 &&
      t >= Math.min(input.blinkT[0], input.blinkT[1])) ||
    t > input.nextBlink - 0.03 ||
    input.hasActiveParticle ||
    (input.hasLayers && !isSlowAct && state !== "sleeping");

  if (state === "sleeping" && actId === null) {
    return active && t - stateStart < 1.2 ? 60 : 15;
  }
  if (active || state !== "waiting") return 60;
  return 30;
}

const PATH_CACHE = new Map<string, Path2D>();
const SEEN_PATHS = new Set<string>();

/** Caches static SVG paths on their second use so moving paths do not grow the cache. */
export function path2d(d: string): Path2D {
  const cached = PATH_CACHE.get(d);
  if (cached) return cached;
  const path = new Path2D(d);
  if (SEEN_PATHS.has(d)) {
    if (PATH_CACHE.size < 900) PATH_CACHE.set(d, path);
  } else {
    if (SEEN_PATHS.size > 1500) SEEN_PATHS.clear();
    SEEN_PATHS.add(d);
  }
  return path;
}

export function fillRoundedRect(
  c: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number | number[],
): void {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fill();
}

export function fillEllipse(
  c: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry = rx,
): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}

export function fillPath(c: CanvasRenderingContext2D, color: string, d: string): void {
  c.fillStyle = color;
  c.fill(path2d(d));
}

export function strokePath(
  c: CanvasRenderingContext2D,
  color: string,
  width: number,
  d: string,
): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.stroke(path2d(d));
}

export function drawStar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const q = i % 2 ? r * 0.36 : r;
    c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  c.closePath();
  c.fill();
  c.restore();
}

export function drawHeart(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.3, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.9, y - r * 1.3, x + r * 1.7, y - r * 0.1, x, y + r);
  c.fill();
}
