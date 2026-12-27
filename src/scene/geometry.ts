import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Euler,
  LatheGeometry,
  Quaternion,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";

import { HALF_PI } from "./math";

/** A mesh under construction, in millimetres. */
export interface Shape {
  positions: number[];
  normals: number[];
  indices: number[];
}

type Placed = readonly [shape: Shape, x: number, y: number, z: number, rotation?: Quaternion];
type NumberList = number[] | Float32Array;

/** Number of cable rings and of corners per ring; the cables are drawn ring by ring when they are pulled out. */
export const CABLE_RINGS = 110;
const CABLE_SIDES = 9;
/** Indices per cable ring. */
export const CABLE_RING_INDICES = CABLE_SIDES * 6;

export const rotation = (x = 0, y = 0, z = 0) => new Quaternion().setFromEuler(new Euler(x, y, z));

const slabRings = (bevelSteps: number) => 2 * bevelSteps + 4;

/** Writes the corners of a slab with rounded corners and edges into the given lists. */
export function writeSlab(
  [width, height, depth, corner, edge]: readonly [number, number, number, number, number],
  cornerSteps: number,
  bevelSteps: number,
  positions: NumberList,
  normals: NumberList,
) {
  const w = width / 2;
  const h = height / 2;
  const d = depth / 2;
  const r = Math.min(corner, w, h);
  const e = Math.min(edge, d, w * 0.9, h * 0.9);
  const around = 4 * cornerSteps;
  const rings = slabRings(bevelSteps);
  let at = 0;
  for (let ring = 0; ring < rings; ring++) {
    const side = ring <= bevelSteps + 1 ? -1 : 1;
    const out = ring === 0 || ring === rings - 1 ? 0 : 1;
    const step = !out ? 0 : ring <= bevelSteps + 1 ? (ring - 1) / bevelSteps : (rings - 2 - ring) / bevelSteps;
    const angle = step * HALF_PI;
    const inset = e * (1 - Math.sin(angle));
    const flat = out ? Math.sin(angle) : 0;
    const z = side * (d - e * (1 - Math.cos(angle)));
    for (let k = 0; k < around; k++) {
      const quarter = (k / cornerSteps) | 0;
      const turn = (quarter + (k % cornerSteps) / (cornerSteps - 1)) * HALF_PI;
      const cx = Math.cos(turn);
      const cy = Math.sin(turn);
      const sx = quarter === 0 || quarter === 3 ? 1 : -1;
      const sy = quarter < 2 ? 1 : -1;
      const radius = Math.max(r - inset, 0);
      const extra = r - inset < 0 ? r - inset : 0;
      positions[at] = out * (sx * (w - r + extra) + cx * radius);
      normals[at++] = cx * flat;
      positions[at] = out * (sy * (h - r + extra) + cy * radius);
      normals[at++] = cy * flat;
      positions[at] = z;
      normals[at++] = side * Math.sqrt(1 - flat * flat);
    }
  }
}

/** Slab with rounded corners (radius `corner`) and edges (radius `edge`). Can be a box and also a cylinder. */
export function slab(
  width: number,
  height: number,
  depth: number,
  corner: number,
  edge: number,
  cornerSteps = 9,
  bevelSteps = 4,
): Shape {
  const shape: Shape = { positions: [], normals: [], indices: [] };
  writeSlab([width, height, depth, corner, edge], cornerSteps, bevelSteps, shape.positions, shape.normals);
  const around = 4 * cornerSteps;
  for (let ring = 0; ring < slabRings(bevelSteps) - 1; ring++) {
    for (let k = 0; k < around; k++) {
      const a = ring * around + k;
      const b = ring * around + ((k + 1) % around);
      shape.indices.push(a, b, a + around, b, b + around, a + around);
    }
  }
  return shape;
}

/** Many small shapes as one. */
export function join(list: readonly Placed[]): Shape {
  const result: Shape = { positions: [], normals: [], indices: [] };
  const v = new Vector3();
  for (const [shape, x, y, z, turn] of list) {
    const offset = result.positions.length / 3;
    for (let i = 0; i < shape.positions.length; i += 3) {
      v.fromArray(shape.positions, i);
      if (turn) v.applyQuaternion(turn);
      result.positions.push(v.x + x, v.y + y, v.z + z);
      v.fromArray(shape.normals, i);
      if (turn) v.applyQuaternion(turn);
      result.normals.push(v.x, v.y, v.z);
    }
    for (const index of shape.indices) result.indices.push(index + offset);
  }
  return result;
}

const shapeOf = (geometry: BufferGeometry): Shape => ({
  positions: [...(geometry.getAttribute("position").array as Float32Array)],
  normals: [...(geometry.getAttribute("normal").array as Float32Array)],
  indices: geometry.index
    ? [...(geometry.index.array as Uint16Array)]
    : Array.from({ length: geometry.getAttribute("position").count }, (_, i) => i),
});

export const fromGeometry = shapeOf;

/** Turns a profile of [radius, height] points around the vertical axis. */
export const lathe = (profile: readonly (readonly [number, number])[], segments: number) =>
  shapeOf(
    new LatheGeometry(
      profile.map(([radius, y]) => new Vector2(radius, y)),
      segments,
    ),
  );

export const cable = (points: readonly Vector3[], radius: number) =>
  shapeOf(
    new TubeGeometry(new CatmullRomCurve3(points.map((point) => point.clone())), CABLE_RINGS, radius, CABLE_SIDES),
  );

export function buffer(positions: Float32Array, normals: Float32Array, indices: number[] | BufferAttribute) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

export interface UnitGeometry {
  geometry: BufferGeometry;
  half: Vector3;
  centre: Vector3;
}

/** Fits a shape into a box from -1 to 1 and remembers its real half size and centre. */
export function fitUnit({ positions, normals, indices }: Shape): UnitGeometry {
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  positions.forEach((value, i) => {
    low[i % 3] = Math.min(low[i % 3] ?? 0, value);
    high[i % 3] = Math.max(high[i % 3] ?? 0, value);
  });
  const centre = low.map((value, k) => (value + (high[k] ?? 0)) / 2);
  const half = low.map((value, k) => Math.max(((high[k] ?? 0) - value) / 2, 0.01));
  const p = new Float32Array(positions.length);
  const n = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    let length = 0;
    for (let k = 0; k < 3; k++) {
      p[i + k] = ((positions[i + k] ?? 0) - (centre[k] ?? 0)) / (half[k] ?? 1);
      n[i + k] = (normals[i + k] ?? 0) * (half[k] ?? 1);
      length += (n[i + k] ?? 0) ** 2;
    }
    length = Math.sqrt(length) || 1;
    for (let k = 0; k < 3; k++) n[i + k] = (n[i + k] ?? 0) / length;
  }
  return { geometry: buffer(p, n, indices), half: new Vector3(...half), centre: new Vector3(...centre) };
}
