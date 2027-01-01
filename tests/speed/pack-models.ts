// node tests/speed/pack-models.ts <model.json> <packed.txt>
// Packs a model exported from the CAD file (positions, normals and indices as base64) for public/scene/.
import { readFile, writeFile } from "node:fs/promises";

import { packModel, unpackModel, type ModelFile, type ModelShape } from "../../src/scene/models/files.ts";

type Exported = Omit<ModelShape, "p" | "n" | "x"> & { p: string; n: string; x: string };

const bytes = (text: string) => new Uint8Array(Buffer.from(text, "base64")).buffer;

const [from, to] = process.argv.slice(2);
if (!from || !to) throw new Error("Usage: node tests/speed/pack-models.ts <model.json> <packed.txt>");
const model: ModelFile = (JSON.parse(await readFile(from, "utf8")) as Exported[]).map(({ p, n, x, ...rest }) => ({
  ...rest,
  p: new Int16Array(bytes(p)),
  n: new Int8Array(bytes(n)),
  x: new Uint16Array(bytes(x)),
}));
const text = packModel(model);
const plain = (file: ModelFile) =>
  JSON.stringify(file.map(({ p, n, x, i, h, j, c }) => [i, h, j, c, [...p], [...n], [...x]]));
if (plain(unpackModel(text)) !== plain(model)) throw new Error("The packed model is not the same");
await writeFile(to, text, "utf8");
console.log(`${to}: ${model.length} shapes, identical after unpacking`);
