import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshPhysicalMaterial,
  Quaternion,
  Vector3,
  type Group,
  type Matrix4,
} from "three";

import { slab, writeSlab } from "./geometry";
import type { Surface } from "./materials";
import { rotation } from "./geometry";
import { PI } from "./math";
import type { PlateSize } from "./parts";
import { castShadow } from "./quick-shadows";

const CORNER_STEPS = 20;
const EDGE_STEPS = 8;

/** A flat thing in space that can carry a print. */
export interface Face {
  position: Vector3;
  quaternion: Quaternion;
  size: PlateSize;
}

export const emptyFace = (size: PlateSize): Face => ({ position: new Vector3(), quaternion: new Quaternion(), size });

/**
 * The body and the screen are one mesh each for all four machines. The mesh really takes the new size, so its
 * corners stay round on the way from the board to the phone.
 */
export class LivePlate implements Face {
  readonly size: PlateSize;
  readonly mesh: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  private readonly shaped = [0, 0, 0, 0, 0];

  constructor(group: Group, size: PlateSize) {
    this.size = [...size];
    const shape = slab(1, 1, 1, 0.1, 0.1, CORNER_STEPS, EDGE_STEPS);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(shape.positions), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(shape.normals), 3));
    geometry.setIndex(Array.from(shape.indices));
    this.mesh = new Mesh(geometry, new MeshPhysicalMaterial({ clearcoatRoughness: 0.04, envMapIntensity: 1 }));
    this.mesh.receiveShadow = true;
    castShadow(this.mesh);
    this.mesh.frustumCulled = false;
    group.add(this.mesh);
  }

  get position() {
    return this.mesh.position;
  }
  get quaternion() {
    return this.mesh.quaternion;
  }

  private shape(size: Readonly<PlateSize>) {
    const { shaped } = this;
    let same = true;
    for (let i = 0; i < 5; i++) {
      const value = (this.size[i] = size[i] ?? 0);
      const rounded = Math.round(value * 1000);
      if (rounded !== shaped[i]) same = false;
      shaped[i] = rounded;
    }
    if (same) return;
    const position = this.mesh.geometry.getAttribute("position");
    const normal = this.mesh.geometry.getAttribute("normal");
    writeSlab(this.size, CORNER_STEPS, EDGE_STEPS, position.array as Float32Array, normal.array as Float32Array);
    position.needsUpdate = true;
    normal.needsUpdate = true;
  }

  /** Puts the plate at `place`, moved by `lift` along its own depth. */
  set(place: Matrix4, size: Readonly<PlateSize>, lift: number, surface: Surface) {
    this.shape(size);
    const { mesh } = this;
    mesh.position.set(0, 0, lift).applyMatrix4(place);
    mesh.quaternion.setFromRotationMatrix(place);
    const { material } = mesh;
    material.color.copy(surface.color);
    material.metalness = surface.metalness;
    material.roughness = surface.roughness;
    material.clearcoat = Math.max(0.002, surface.clearcoat);
  }
}

const FLIP = rotation(0, PI);
const offset = new Vector3();
const scale = new Vector3();
const turn = new Quaternion();

/** Lays a print on the front of a face, or with `rear` on its back. */
export function cover(print: Mesh, face: Face, opacity: number, share: number, rear = 0) {
  print.visible = opacity > 0.004;
  if (!Array.isArray(print.material)) print.material.opacity = opacity;
  const [width, height, depth] = face.size;
  scale.set(width * share, height * share, 1);
  offset
    .set(0, 0, 1)
    .applyQuaternion(face.quaternion)
    .multiplyScalar((depth / 2 + Math.max(0.06, width * 0.0004)) * (rear ? -rear : 1))
    .add(face.position);
  turn.copy(face.quaternion);
  if (rear) turn.multiply(FLIP);
  print.matrix.compose(offset, turn, scale);
}
