import { compositeOver, parseCssColor, type Rgba } from "./contrast.ts";

export interface SamplePoint {
  x: number;
  y: number;
  bg: Rgba;
}

export interface RecordedText {
  text: string;
  fg: Rgba;
  fontSize: number;
  fontWeight: number;
  x: number;
  y: number;
  samples: readonly SamplePoint[];
}

type Matrix = readonly [number, number, number, number, number, number];
type Point = readonly [number, number];

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

function mul(m1: Matrix, m2: Matrix): Matrix {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function apply(m: Matrix, x: number, y: number): Point {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

export function parseCanvasColor(raw: string): Rgba {
  const trimmed = raw.trim();
  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      const [h0 = "0", h1 = "0", h2 = "0"] = hex;
      return {
        r: parseInt(h0 + h0, 16),
        g: parseInt(h1 + h1, 16),
        b: parseInt(h2 + h2, 16),
        a: 1,
      };
    }
    if (hex.length === 6) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1,
      };
    }
  }
  const parsed = parseCssColor(trimmed);
  if (!parsed) throw new Error(`Cannot parse canvas color "${raw}"`);
  return parsed;
}

export function formatHex(c: Pick<Rgba, "r" | "g" | "b">): string {
  const hex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");
  return `#${hex(c.r)}${hex(c.g)}${hex(c.b)}`;
}

class RecordingGradient {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly stops: { offset: number; color: Rgba }[] = [];

  constructor(x0: number, y0: number, x1: number, y1: number) {
    this.x0 = x0;
    this.y0 = y0;
    this.x1 = x1;
    this.y1 = y1;
  }

  addColorStop(offset: number, color: string) {
    this.stops.push({ offset, color: parseCanvasColor(color) });
    this.stops.sort((a, b) => a.offset - b.offset);
  }
}

type FillPaint =
  | { kind: "solid"; color: Rgba }
  | { kind: "gradient"; x0: number; y0: number; x1: number; y1: number; stops: readonly { offset: number; color: Rgba }[] };

function samplePaint(paint: FillPaint, x: number, y: number): Rgba {
  if (paint.kind === "solid") return paint.color;
  const { x0, y0, x1, y1, stops } = paint;
  const first = stops[0];
  if (!first) return { r: 0, g: 0, b: 0, a: 0 };
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / lenSq)) : 0;
  if (t <= first.offset) return first.color;
  const last = stops[stops.length - 1] ?? first;
  if (t >= last.offset) return last.color;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (!a || !b) continue;
    if (t >= a.offset && t <= b.offset) {
      const span = b.offset - a.offset;
      const f = span > 0 ? (t - a.offset) / span : 0;
      return {
        r: a.color.r + (b.color.r - a.color.r) * f,
        g: a.color.g + (b.color.g - a.color.g) * f,
        b: a.color.b + (b.color.b - a.color.b) * f,
        a: a.color.a + (b.color.a - a.color.a) * f,
      };
    }
  }
  return last.color;
}

interface FilledArea {
  polygons: readonly (readonly Point[])[];
  rule: CanvasFillRule;
  paint: FillPaint;
  alpha: number;
}

function pointInPolygon(x: number, y: number, poly: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pi = poly[i];
    const pj = poly[j];
    if (!pi || !pj) continue;
    const [xi, yi] = pi;
    const [xj, yj] = pj;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function containsPoint(area: FilledArea, x: number, y: number): boolean {
  let hits = 0;
  for (const poly of area.polygons) {
    if (poly.length >= 3 && pointInPolygon(x, y, poly)) hits++;
  }
  return area.rule === "evenodd" ? hits % 2 === 1 : hits > 0;
}

function parseFont(font: string): { weight: number; size: number } {
  const sizeMatch = /([\d.]+)px/i.exec(font);
  const size = sizeMatch ? Number(sizeMatch[1]) : 16;
  const weightMatch = /^\s*(\d{3})\b/.exec(font);
  const weight = weightMatch ? Number(weightMatch[1]) : /\bbold\b/i.test(font) ? 700 : 400;
  return { weight, size };
}

interface SavedState {
  matrix: Matrix;
  fillStyle: string | RecordingGradient;
  globalAlpha: number;
  font: string;
  textAlign: CanvasTextAlign;
}

/**
 * Lightweight 2D canvas context recorder for unit-testing contrast of canvas-drawn texts.
 * Records filled areas in draw order and samples the composited ground under each `fillText`.
 */
export class RecordingContext2D {
  fillStyle: string | RecordingGradient = "#000";
  strokeStyle: string | RecordingGradient = "#000";
  globalAlpha = 1;
  font = "400 16px sans-serif";
  textAlign: CanvasTextAlign = "left";
  lineWidth = 1;
  lineCap: CanvasLineCap = "butt";
  lineJoin: CanvasLineJoin = "miter";
  shadowColor = "rgba(0,0,0,0)";
  shadowBlur = 0;
  shadowOffsetY = 0;

  readonly areas: FilledArea[] = [];
  readonly texts: RecordedText[] = [];

  private matrix: Matrix = IDENTITY;
  private readonly stack: SavedState[] = [];
  private subpaths: Point[][] = [];
  private current: Point[] | null = null;

  save() {
    this.stack.push({
      matrix: this.matrix,
      fillStyle: this.fillStyle,
      globalAlpha: this.globalAlpha,
      font: this.font,
      textAlign: this.textAlign,
    });
  }

  restore() {
    const prev = this.stack.pop();
    if (!prev) return;
    this.matrix = prev.matrix;
    this.fillStyle = prev.fillStyle;
    this.globalAlpha = prev.globalAlpha;
    this.font = prev.font;
    this.textAlign = prev.textAlign;
  }

  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) {
    this.matrix = [a, b, c, d, e, f];
  }

  translate(x: number, y: number) {
    this.matrix = mul(this.matrix, [1, 0, 0, 1, x, y]);
  }

  scale(sx: number, sy: number) {
    this.matrix = mul(this.matrix, [sx, 0, 0, sy, 0, 0]);
  }

  rotate(angle: number) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    this.matrix = mul(this.matrix, [cos, sin, -sin, cos, 0, 0]);
  }

  createLinearGradient(x0: number, y0: number, x1: number, y1: number) {
    return new RecordingGradient(x0, y0, x1, y1);
  }

  clearRect() {
    this.areas.length = 0;
  }

  beginPath() {
    this.subpaths = [];
    this.current = null;
  }

  closePath() {
    this.current = null;
  }

  moveTo(x: number, y: number) {
    const p = apply(this.matrix, x, y);
    this.current = [p];
    this.subpaths.push(this.current);
  }

  lineTo(x: number, y: number) {
    const p = apply(this.matrix, x, y);
    if (!this.current) {
      this.current = [p];
      this.subpaths.push(this.current);
    } else {
      this.current.push(p);
    }
  }

  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) {
    const p0 = this.current?.[this.current.length - 1] ?? apply(this.matrix, x, y);
    const p1 = apply(this.matrix, cpx, cpy);
    const p2 = apply(this.matrix, x, y);
    const steps = 16;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const px = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
      const py = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      this.current?.push([px, py]);
    }
  }

  bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) {
    const p0 = this.current?.[this.current.length - 1] ?? apply(this.matrix, x, y);
    const p1 = apply(this.matrix, cp1x, cp1y);
    const p2 = apply(this.matrix, cp2x, cp2y);
    const p3 = apply(this.matrix, x, y);
    const steps = 16;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const px = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const py = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      this.current?.push([px, py]);
    }
  }

  rect(x: number, y: number, w: number, h: number) {
    this.subpaths.push([
      apply(this.matrix, x, y),
      apply(this.matrix, x + w, y),
      apply(this.matrix, x + w, y + h),
      apply(this.matrix, x, y + h),
    ]);
    this.current = null;
  }

  roundRect(x: number, y: number, w: number, h: number) {
    this.rect(x, y, w, h);
  }

  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
    const steps = 24;
    const pts: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / steps;
      pts.push(apply(this.matrix, x + Math.cos(a) * radius, y + Math.sin(a) * radius));
    }
    this.subpaths.push(pts);
    this.current = null;
  }

  ellipse(x: number, y: number, rx: number, ry: number, rotation: number, startAngle: number, endAngle: number) {
    const steps = 24;
    const pts: Point[] = [];
    const cosR = Math.cos(rotation);
    const sinR = Math.sin(rotation);
    for (let i = 0; i <= steps; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / steps;
      const lx = Math.cos(a) * rx;
      const ly = Math.sin(a) * ry;
      pts.push(apply(this.matrix, x + lx * cosR - ly * sinR, y + lx * sinR + ly * cosR));
    }
    this.subpaths.push(pts);
    this.current = null;
  }

  private resolveFillPaint(): FillPaint {
    if (this.fillStyle instanceof RecordingGradient) {
      const [gx0, gy0] = apply(this.matrix, this.fillStyle.x0, this.fillStyle.y0);
      const [gx1, gy1] = apply(this.matrix, this.fillStyle.x1, this.fillStyle.y1);
      return { kind: "gradient", x0: gx0, y0: gy0, x1: gx1, y1: gy1, stops: [...this.fillStyle.stops] };
    }
    return { kind: "solid", color: parseCanvasColor(this.fillStyle) };
  }

  fill(rule: CanvasFillRule = "nonzero") {
    if (this.subpaths.length === 0) return;
    this.areas.push({
      polygons: this.subpaths.map((p) => [...p]),
      rule,
      paint: this.resolveFillPaint(),
      alpha: this.globalAlpha,
    });
  }

  fillRect(x: number, y: number, w: number, h: number) {
    const poly: Point[] = [
      apply(this.matrix, x, y),
      apply(this.matrix, x + w, y),
      apply(this.matrix, x + w, y + h),
      apply(this.matrix, x, y + h),
    ];
    this.areas.push({
      polygons: [poly],
      rule: "nonzero",
      paint: this.resolveFillPaint(),
      alpha: this.globalAlpha,
    });
  }

  stroke() {
    // Non-fill strokes do not form text ground.
  }

  strokeRect() {
    // Non-fill strokes do not form text ground.
  }

  setLineDash() {
    // No-op for contrast recording.
  }

  clip() {
    // No-op for contrast recording.
  }

  drawImage() {
    // Images (app icons, face canvas, CrewUp preview) are tested on their own canvases.
  }

  measureText(text: string): { width: number } {
    const { size } = parseFont(this.font);
    return { width: text.length * size * 0.52 };
  }

  sampleGround(x: number, y: number): Rgba {
    let acc: Rgba = { r: 0, g: 0, b: 0, a: 1 };
    for (const area of this.areas) {
      if (!containsPoint(area, x, y)) continue;
      const c = samplePaint(area.paint, x, y);
      const effective: Rgba = { r: c.r, g: c.g, b: c.b, a: c.a * area.alpha };
      acc = effective.a >= 0.999 ? { ...effective, a: 1 } : compositeOver(effective, acc);
    }
    return acc;
  }

  fillText(text: string, x: number, y: number) {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (this.fillStyle instanceof RecordingGradient) return;
    const { weight, size } = parseFont(this.font);
    const scaleX = Math.hypot(this.matrix[0], this.matrix[1]);
    const scaleY = Math.hypot(this.matrix[2], this.matrix[3]);
    const [tx, ty] = apply(this.matrix, x, y);
    const width = this.measureText(trimmed).width * scaleX;
    const effectiveSize = size * scaleY;
    const midY = ty - effectiveSize * 0.35;

    let leftX: number;
    let rightX: number;
    if (this.textAlign === "center") {
      leftX = tx - width / 2;
      rightX = tx + width / 2;
    } else if (this.textAlign === "right" || this.textAlign === "end") {
      leftX = tx - width;
      rightX = tx;
    } else {
      leftX = tx;
      rightX = tx + width;
    }
    const inset = Math.min(width * 0.05, 4);
    const xs = [leftX + inset, (leftX + rightX) / 2, rightX - inset];
    const samples: SamplePoint[] = xs.map((sx) => ({
      x: sx,
      y: midY,
      bg: this.sampleGround(sx, midY),
    }));

    const parsed = parseCanvasColor(this.fillStyle);
    this.texts.push({
      text: trimmed,
      fg: { r: parsed.r, g: parsed.g, b: parsed.b, a: parsed.a * this.globalAlpha },
      fontSize: effectiveSize,
      fontWeight: weight,
      x: tx,
      y: ty,
      samples,
    });
  }
}

export function createRecordingCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: RecordingContext2D;
} {
  const ctx = new RecordingContext2D();
  const canvas = {
    width,
    height,
    getContext: (id: string) => (id === "2d" ? ctx : null),
  } as unknown as HTMLCanvasElement;
  return { canvas, ctx };
}
