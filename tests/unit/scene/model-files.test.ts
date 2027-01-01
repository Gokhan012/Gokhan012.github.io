import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

import { packModel, unpackModel, type ModelFile } from "../../../src/scene/models/files";

test("a packed model comes back exactly, with the largest steps too", () => {
  const model: ModelFile = [
    {
      i: 3,
      h: [1, 2.5, 3],
      j: "w1",
      p: Int16Array.of(-32768, 32767, 0, 32767, -32768, -1, 5, 6, 7),
      n: Int8Array.of(-128, 127, 0, 127, -128, -1, 1, 2, 3),
      x: Uint16Array.of(0, 1, 2, 2, 1, 0, 65535, 0, 3),
      c: [[[1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 2, 3], "f1ece1"]],
    },
    { i: 4, h: [1, 1, 1], p: Int16Array.of(9, 8, 7), n: Int8Array.of(0, 0, 127), x: Uint16Array.of(0, 0, 0), c: [] },
  ];
  expect(unpackModel(packModel(model))).toEqual(model);
});

test.each(["robot", "hoparlor"])("the file of %s is whole", (name) => {
  const text = readFileSync(`public/scene/${name}.txt`, "utf8");
  const model = unpackModel(text);
  expect(model.length).toBeGreaterThan(10);
  for (const { p, x } of model) expect(Math.max(...x)).toBeLessThan(p.length / 3);
  // A line ending changed by git would damage it.
  expect(packModel(model)).toBe(text);
  expect(() => unpackModel(text.slice(0, -1))).toThrow();
});
