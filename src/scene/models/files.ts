/** One shape of a model exported from the CAD file; numbers are packed as base64. */
export interface ModelShape {
  /** Index of the shape in the CAD file. */
  i: number;
  /** Positions, Int16 scaled to -1..1. */
  p: string;
  /** Normals, Int8 scaled to -1..1. */
  n: string;
  /** Triangle indices, Uint16. */
  x: string;
  /** Half size in millimetres. */
  h: [number, number, number];
  /** Moving group the shape belongs to, if any. */
  j?: string;
  /** Copies: rotation matrix by columns, position, colour. */
  c: [rotation: number[], position: [number, number, number], colour: string][];
}

export type ModelFile = ModelShape[];

type PackedArray = Int16ArrayConstructor | Int8ArrayConstructor | Uint16ArrayConstructor;

export function unpack<T extends PackedArray>(text: string, type: T) {
  const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
  return new type(bytes.buffer) as InstanceType<T>;
}
