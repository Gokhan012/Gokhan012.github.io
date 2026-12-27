import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { decodePng, encodePng, type Image } from "./png.ts";

export interface Limits {
  /** A pixel counts as different when one of its channels is off by more than this (0-255). */
  tolerance: number;
  /** Largest allowed share of different pixels in one image (0-1). */
  maxDifferent: number;
}

export const defaultLimits: Limits = { tolerance: 8, maxDifferent: 0.001 };

export interface Difference {
  /** Share of pixels above the tolerance (0-1). */
  different: number;
  /** Average channel difference over the whole image (0-255). */
  mean: number;
  /** Largest channel difference (0-255). */
  max: number;
}

export interface FileResult {
  name: string;
  ok: boolean;
  difference?: Difference;
  /** Why the images could not be compared, for example a missing file. */
  problem?: string;
}

/** Compares two images of the same size. With `paint`, different pixels are drawn red on a dimmed copy. */
export function compareImages(a: Image, b: Image, tolerance: number, paint?: Uint8Array): Difference {
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(`Size differs: ${a.width}x${a.height} and ${b.width}x${b.height}`);
  }
  let count = 0;
  let total = 0;
  let max = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    let worst = 0;
    for (let c = 0; c < 4; c++) {
      const gap = Math.abs((a.data[i + c] as number) - (b.data[i + c] as number));
      total += gap;
      if (gap > worst) worst = gap;
    }
    if (worst > max) max = worst;
    const differs = worst > tolerance;
    if (differs) count++;
    if (paint) {
      for (let c = 0; c < 3; c++) paint[i + c] = differs ? (c === 0 ? 255 : 0) : (a.data[i + c] as number) >> 2;
      paint[i + 3] = 255;
    }
  }
  return { different: count / (a.width * a.height), mean: total / a.data.length, max };
}

/** Compares every PNG of two folders. Diff images are written to `diffDir` for the ones that fail. */
export async function compareFolders(
  expectedDir: string,
  actualDir: string,
  { limits = defaultLimits, diffDir }: { limits?: Limits; diffDir?: string } = {},
): Promise<FileResult[]> {
  const list = async (dir: string) => (await readdir(dir)).filter((name) => name.endsWith(".png"));
  const [expected, actual] = await Promise.all([list(expectedDir), list(actualDir)]);
  const names = [...new Set([...expected, ...actual])].sort();
  if (names.length === 0) throw new Error("There are no PNG files to compare");

  const results: FileResult[] = [];
  for (const name of names) {
    if (!expected.includes(name) || !actual.includes(name)) {
      results.push({ name, ok: false, problem: `missing in ${expected.includes(name) ? actualDir : expectedDir}` });
      continue;
    }
    const [fileA, fileB] = await Promise.all([readFile(join(expectedDir, name)), readFile(join(actualDir, name))]);
    if (fileA.equals(fileB)) {
      results.push({ name, ok: true, difference: { different: 0, mean: 0, max: 0 } });
      continue;
    }
    try {
      const a = decodePng(fileA);
      const b = decodePng(fileB);
      const difference = compareImages(a, b, limits.tolerance);
      const ok = difference.different <= limits.maxDifferent;
      results.push({ name, ok, difference });
      if (!ok && diffDir) {
        const data = new Uint8Array(a.data.length);
        compareImages(a, b, limits.tolerance, data);
        await mkdir(diffDir, { recursive: true });
        await writeFile(join(diffDir, name), encodePng({ width: a.width, height: a.height, data }));
      }
    } catch (error) {
      results.push({ name, ok: false, problem: error instanceof Error ? error.message : String(error) });
    }
  }
  return results;
}
