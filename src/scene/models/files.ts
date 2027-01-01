/** One shape of a model exported from the CAD file. */
export interface ModelShape {
  /** Index of the shape in the CAD file. */
  i: number;
  /** Positions, scaled to -1..1. */
  p: Int16Array;
  /** Normals, scaled to -1..1. */
  n: Int8Array;
  /** Triangle indices. */
  x: Uint16Array;
  /** Half size in millimetres. */
  h: [number, number, number];
  /** Moving group the shape belongs to, if any. */
  j?: string;
  /** Copies: rotation matrix by columns, position, colour. */
  c: [rotation: number[], position: [number, number, number], colour: string][];
}

export type ModelFile = ModelShape[];

/** What stands in the first line of a packed model for each shape. */
type Heading = Omit<ModelShape, "p" | "n" | "x"> & { corners: number; indices: number };

// A packed model is a text: one line of JSON, then one letter (0-255) per byte. The numbers are stored as steps
// from the one before, low and high bytes apart, because gzip, which every web server applies to text, then
// makes the file much smaller. Nothing is rounded: unpacking gives back exactly the same numbers.

/** Small steps in both directions become small positive numbers. */
const fold = (step: number) => (step << 1) ^ (step >> 31);
const unfold = (value: number) => (value >>> 1) ^ -(value & 1);

/** Only used by tests/speed/pack-models.ts. */
export function packModel(file: ModelFile): string {
  const planes: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  const [low, high, normals, indexLow, indexHigh] = planes;
  const headings = file.map(({ p, n, x, ...rest }): Heading => {
    for (let axis = 0; axis < 3; axis++) {
      let before = 0;
      for (let i = axis; i < p.length; i += 3) {
        const value = p[i] ?? 0;
        const step = fold(((value - before) << 16) >> 16) & 0xffff;
        low.push(step & 255);
        high.push(step >> 8);
        before = value;
      }
      before = 0;
      for (let i = axis; i < n.length; i += 3) {
        const value = n[i] ?? 0;
        normals.push(fold(((value - before) << 24) >> 24) & 255);
        before = value;
      }
    }
    // Most corners are used for the first time in their own order, so the distance to the next new one is small.
    let next = 0;
    for (const index of x) {
      const step = (next - index) & 0xffff;
      if (index === next) next++;
      indexLow.push(step & 255);
      indexHigh.push(step >> 8);
    }
    return { ...rest, corners: p.length / 3, indices: x.length };
  });
  return `${JSON.stringify(headings)}\n${planes
    .flat()
    .map((byte) => String.fromCharCode(byte))
    .join("")}`;
}

export function unpackModel(text: string): ModelFile {
  const start = text.indexOf("\n") + 1;
  const headings = JSON.parse(text.slice(0, start)) as Heading[];
  let corners = 0;
  let indices = 0;
  for (const heading of headings) {
    corners += heading.corners;
    indices += heading.indices;
  }
  let low = start;
  let high = low + corners * 3;
  let normal = high + corners * 3;
  let indexLow = normal + corners * 3;
  let indexHigh = indexLow + indices;
  if (text.length !== indexHigh + indices) throw new Error("A model file is damaged");
  return headings.map(({ corners, indices, ...rest }) => {
    const p = new Int16Array(corners * 3);
    const n = new Int8Array(corners * 3);
    const x = new Uint16Array(indices);
    // The typed arrays cut the sums back to their own range.
    for (let axis = 0; axis < 3; axis++) {
      let position = 0;
      let direction = 0;
      for (let i = axis; i < p.length; i += 3) {
        p[i] = position += unfold(text.charCodeAt(low++) | (text.charCodeAt(high++) << 8));
        n[i] = direction += unfold(text.charCodeAt(normal++));
      }
    }
    let next = 0;
    for (let i = 0; i < indices; i++) {
      const index = (next - (text.charCodeAt(indexLow++) | (text.charCodeAt(indexHigh++) << 8))) & 0xffff;
      if (index === next) next++;
      x[i] = index;
    }
    return { ...rest, p, n, x };
  });
}
