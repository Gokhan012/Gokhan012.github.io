import {
  BufferAttribute,
  BufferGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Vector3,
  type Group,
  type Texture,
} from "three";

import type { Stop } from "./contract";
import { buffer } from "./geometry";
import { linear, vertexFinish } from "./materials";
import type { Model, Part, PartTraits, Plate } from "./parts";
import { SMALL_PARTS } from "./renderer";
import { castShadow } from "./quick-shadows";

/** One mesh of a machine: a part that acts alone, or many parts that always move together. */
export interface Piece extends PartTraits {
  mesh: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  /** Place in the finished machine. */
  home: Matrix4;
  /** The same place seen from the middle of the body plate. */
  fromBody: Matrix4;
  /** Height above the middle of the body plate. */
  depth: number;
  part: Part;
}

/** Shorter parts than this are left out of the mirror in the floor. */
const SMALL = [4, 3, 24, 14] as const;
const ONE = new Vector3(1, 1, 1);

export const poseOf = (plate: Plate) => new Matrix4().compose(plate.position, plate.rotation, ONE);

const isAlone = (part: Part) =>
  (part.fixture !== undefined && part.fixture !== "stand") ||
  part.led !== undefined ||
  Boolean(part.surface.opacity) ||
  part.assembly === "chip";

/** Parts with the same key can share a mesh. */
function keyOf(part: Part, stop: Stop, depth: number) {
  const extra = part.assembly !== undefined || part.stowaway === true;
  const under = stop === 0 && !extra && depth < -1;
  const rear = stop === 1 && !extra && depth < -4.4;
  return [
    part.fixture,
    part.group,
    part.unit,
    part.assembly,
    part.closed,
    part.stowaway,
    under,
    rear,
    part.surface.glow,
  ].join("|");
}

function paint(part: Part, colours: Float32Array, finishes: Float32Array, from: number, count: number) {
  const { color, metalness, roughness, clearcoat } = part.surface;
  for (let i = from; i < from + count; i++) {
    colours.set([color.r, color.g, color.b], i * 3);
    finishes.set([metalness, roughness, clearcoat], i * 3);
  }
}

const indicesOf = (geometry: BufferGeometry) => geometry.index?.array ?? new Uint16Array();

/** Bakes places, colours and materials into the vertices, so hundreds of parts need only a few draw calls. */
function merge(parts: readonly Part[]): BufferGeometry {
  let vertices = 0;
  let corners = 0;
  for (const { geometry } of parts) {
    vertices += geometry.getAttribute("position").count;
    corners += indicesOf(geometry).length;
  }
  const positions = new Float32Array(vertices * 3);
  const normals = new Float32Array(vertices * 3);
  const colours = new Float32Array(vertices * 3);
  const finishes = new Float32Array(vertices * 3);
  const indices = vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  const place = new Matrix4();
  const turn = new Matrix3();
  const point = new Vector3();
  let vertex = 0;
  let corner = 0;
  for (const part of parts) {
    place.compose(part.position, part.rotation, part.half);
    turn.getNormalMatrix(place);
    const from = part.geometry.getAttribute("position").array;
    const directions = part.geometry.getAttribute("normal").array;
    const count = from.length / 3;
    for (let i = 0; i < count; i++) {
      const to = (vertex + i) * 3;
      point
        .fromArray(from, i * 3)
        .applyMatrix4(place)
        .toArray(positions, to);
      point
        .fromArray(directions, i * 3)
        .applyMatrix3(turn)
        .normalize()
        .toArray(normals, to);
    }
    paint(part, colours, finishes, vertex, count);
    for (const index of Array.from(indicesOf(part.geometry))) indices[corner++] = index + vertex;
    vertex += count;
  }
  const geometry = buffer(positions, normals, new BufferAttribute(indices, 1));
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.setAttribute("mrv", new BufferAttribute(finishes, 3));
  return geometry;
}

function alone(part: Part): BufferGeometry {
  const count = part.geometry.getAttribute("position").count;
  const colours = new Float32Array(count * 3);
  const finishes = new Float32Array(count * 3);
  paint(part, colours, finishes, 0, count);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", part.geometry.getAttribute("position"));
  geometry.setAttribute("normal", part.geometry.getAttribute("normal"));
  geometry.setIndex(part.geometry.index);
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.setAttribute("mrv", new BufferAttribute(finishes, 3));
  return geometry;
}

/** Builds the meshes of a machine and adds them, still hidden, to `group`. */
export function buildPieces(model: Model, stop: Stop, group: Group, grain: Texture): Piece[] {
  const toBody = poseOf(model.frame).invert();
  const singles: { parts: Part[]; depth: number }[] = [];
  const shared = new Map<string, { parts: Part[]; depth: number }>();
  let hasBase = false;
  const place = new Matrix4();
  for (const part of model.parts) {
    const depth = place.compose(part.position, part.rotation, part.half).premultiply(toBody).elements[14] ?? 0;
    // The first part of the stand is its base; it slides while the others rise.
    if (part.fixture === "stand" && !hasBase) {
      hasBase = true;
      singles.push({ parts: [part], depth });
    } else if (isAlone(part)) singles.push({ parts: [part], depth });
    else {
      const key = keyOf(part, stop, depth);
      const entry = shared.get(key);
      if (entry) entry.parts.push(part);
      else shared.set(key, { parts: [part], depth });
    }
  }
  const build = (parts: Part[], depth: number, merged: boolean): Piece | undefined => {
    const part = parts[0];
    if (!part) return undefined;
    const { opacity, glow } = part.surface;
    const half = merged ? new Vector3(1, 1, 1) : part.half;
    const material = new MeshPhysicalMaterial({
      emissive: glow ? linear(glow) : 0,
      envMapIntensity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      transparent: Boolean(opacity),
      opacity: opacity ? opacity : 1,
      depthWrite: !opacity,
    });
    const mesh = new Mesh(merged ? merge(parts) : alone(part), vertexFinish(material, half, grain));
    mesh.receiveShadow = !opacity;
    mesh.visible = false;
    mesh.matrixAutoUpdate = false;
    if (!merged && half.length() < SMALL[stop]) mesh.layers.set(SMALL_PARTS);
    if (!opacity) castShadow(mesh);
    group.add(mesh);
    const home = merged ? new Matrix4() : new Matrix4().compose(part.position, part.rotation, part.half);
    const { fixture, path, assembly, closed, stowaway, unit, led } = part;
    return {
      mesh,
      home,
      fromBody: home.clone().premultiply(toBody),
      depth,
      part,
      fixture,
      path,
      assembly,
      closed,
      stowaway,
      unit,
      led,
      group: part.group,
    };
  };
  return [
    ...singles.map(({ parts, depth }) => build(parts, depth, false)),
    ...[...shared.values()].map(({ parts, depth }) => build(parts, depth, true)),
  ].filter((piece) => piece !== undefined);
}

/** Shows a piece moved by `move` from its place in the machine. */
export function put(piece: Piece, move: Matrix4, visible = true) {
  piece.mesh.visible = visible;
  if (visible) piece.mesh.matrix.multiplyMatrices(move, piece.home);
}
