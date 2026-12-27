import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { compareFolders, compareImages } from "../baseline/compare.ts";
import { decodePng, encodePng, type Image } from "../baseline/png.ts";

const grey = (width: number, height: number, value = 100): Image => {
  const data = new Uint8Array(width * height * 4).fill(value);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return { width, height, data };
};

describe("png", () => {
  it("reads back what it writes", () => {
    const image = grey(7, 5);
    image.data.set([1, 2, 3, 4], 12);
    expect(decodePng(encodePng(image))).toEqual(image);
  });

  it("undoes all five row filters", () => {
    // 2 pixel wide RGB rows; every row decodes to the same two pixels.
    const pixels = [10, 20, 30, 40, 60, 80];
    const rows = [
      [0, 10, 20, 30, 40, 60, 80],
      [1, 10, 20, 30, 30, 40, 50], // left
      [2, 0, 0, 0, 0, 0, 0], // up
      [3, 5, 10, 15, 15, 20, 25], // average
      [4, 0, 0, 0, 0, 0, 0], // paeth
    ];
    const template = encodePng(grey(2, 5));
    const body = deflateSync(Buffer.from(rows.flat()));
    const header = Buffer.from(template.subarray(0, 33));
    header[25] = 2; // colour type RGB
    const size = Buffer.alloc(4);
    size.writeUInt32BE(body.length);
    const png = Buffer.concat([header, size, Buffer.from("IDAT"), body, Buffer.alloc(4)]);
    const { data } = decodePng(png);
    for (let y = 0; y < 5; y++) {
      const row = [...data.subarray(y * 8, y * 8 + 8)];
      expect(row).toEqual([...pixels.slice(0, 3), 255, ...pixels.slice(3), 255]);
    }
  });

  it("rejects other files", () => {
    expect(() => decodePng(Buffer.from("not a png at all"))).toThrow("Not a PNG");
  });
});

describe("compareImages", () => {
  it("counts only pixels above the tolerance", () => {
    const a = grey(10, 10);
    const b = grey(10, 10);
    b.data[0] = 108; // exactly at the tolerance
    b.data[4] = 109; // one above
    const result = compareImages(a, b, 8);
    expect(result.different).toBe(0.01);
    expect(result.max).toBe(9);
    expect(result.mean).toBeCloseTo(17 / 400);
  });

  it("refuses images of different size", () => {
    expect(() => compareImages(grey(2, 2), grey(2, 3), 8)).toThrow("Size differs");
  });
});

describe("compareFolders", () => {
  let root: string;
  const put = (folder: string, name: string, image: Image) => writeFile(join(root, folder + name), encodePng(image));

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "compare-"));
    await Promise.all([mkdir(join(root, "a")), mkdir(join(root, "b"))]);
  });
  afterEach(() => rm(root, { recursive: true, force: true }));

  it("reports equal, changed, resized and missing images", async () => {
    await put("a/", "same.png", grey(20, 20));
    await put("b/", "same.png", grey(20, 20));
    await put("a/", "changed.png", grey(20, 20));
    await put("b/", "changed.png", grey(20, 20, 200));
    await put("a/", "size.png", grey(20, 20));
    await put("b/", "size.png", grey(20, 21));
    await put("a/", "gone.png", grey(20, 20));

    const diffDir = join(root, "diff");
    const results = await compareFolders(join(root, "a"), join(root, "b"), { diffDir });
    const ok = Object.fromEntries(results.map((r) => [r.name, r.ok]));
    expect(ok).toEqual({ "same.png": true, "changed.png": false, "size.png": false, "gone.png": false });
    expect(results.find((r) => r.name === "changed.png")?.difference?.different).toBe(1);
    expect(results.find((r) => r.name === "gone.png")?.problem).toContain("missing");
    expect(await readdir(diffDir)).toEqual(["changed.png"]);
  });

  it("fails instead of passing when there is nothing to compare", async () => {
    await expect(compareFolders(join(root, "a"), join(root, "b"))).rejects.toThrow("no PNG");
  });
});
