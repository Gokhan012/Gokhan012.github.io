import { Matrix4, Quaternion, Vector3 } from "three";

import { buffer, type UnitGeometry } from "../geometry";
import { unpack, type ModelFile, type ModelShape } from "./files";

export interface CadCopy {
  shape: ModelShape;
  geometry: UnitGeometry;
  /** Which copy of the shape this is. */
  copy: number;
  position: Vector3;
  rotation: Quaternion;
  colour: string;
}

/** Every placed copy of every shape in a model file. */
export function* cadCopies(file: ModelFile): Generator<CadCopy> {
  for (const shape of file) {
    const geometry: UnitGeometry = {
      geometry: buffer(
        Float32Array.from(unpack(shape.p, Int16Array), (v) => v / 32767),
        Float32Array.from(unpack(shape.n, Int8Array), (v) => v / 127),
        [...unpack(shape.x, Uint16Array)],
      ),
      half: new Vector3(...shape.h),
      centre: new Vector3(),
    };
    for (const [copy, [m, position, colour]] of shape.c.entries()) {
      const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0] = m;
      const matrix = new Matrix4().set(a, d, g, 0, b, e, h, 0, c, f, i, 0, 0, 0, 0, 1);
      yield {
        shape,
        geometry,
        copy,
        position: new Vector3(...position),
        rotation: new Quaternion().setFromRotationMatrix(matrix),
        colour,
      };
    }
  }
}
