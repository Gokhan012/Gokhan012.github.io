// npm run baseline:compare <expected folder> <actual folder>
// Compares the images and, when both folders have it, draw-calls.txt.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { compareFolders, defaultLimits } from "./compare.ts";

const [expected, actual] = process.argv.slice(2);
if (!expected || !actual) {
  console.error("Usage: npm run baseline:compare <expected folder> <actual folder>");
  process.exit(2);
}

const diffDir = join(import.meta.dirname, "runs", "diff");
const results = await compareFolders(expected, actual, { diffDir });
const percent = (share: number) => `${(share * 100).toFixed(4)}%`;

for (const { name, ok, difference, problem } of results) {
  if (difference?.max === 0) continue;
  const numbers = difference
    ? `different ${percent(difference.different)}, mean ${difference.mean.toFixed(4)}, max ${difference.max}`
    : problem;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${numbers}`);
}

const measured = results.flatMap(({ difference }) => (difference ? [difference] : []));
const failed = results.filter(({ ok }) => !ok).length;
console.log(
  [
    `${results.length} images, ${measured.filter(({ max }) => max === 0).length} identical, ${failed} failed`,
    `limit: ${percent(defaultLimits.maxDifferent)} of pixels off by more than ${defaultLimits.tolerance}/255`,
    `worst share of different pixels: ${percent(Math.max(0, ...measured.map((d) => d.different)))}`,
    `worst mean difference: ${Math.max(0, ...measured.map((d) => d.mean)).toFixed(4)}/255`,
    `largest single channel difference: ${Math.max(0, ...measured.map((d) => d.max))}/255`,
  ].join("\n"),
);

/** Draw calls by image name. */
const calls = async (dir: string) =>
  readFile(join(dir, "draw-calls.txt"), "utf8").then(
    (text) =>
      new Map(
        text
          .trim()
          .split("\n")
          .map((line) => line.trim().split(/\s+/))
          .map(([count, name = ""]) => [name, Number(count)] as const),
      ),
    () => undefined,
  );
const [before, after] = await Promise.all([calls(expected), calls(actual)]);
if (before && after) {
  // Fewer calls for the same picture are welcome, more are not. Images that only one side has count as wrong.
  const names = [...new Set([...before.keys(), ...after.keys()])];
  const wrong = names.filter((name) => !((after.get(name) ?? Infinity) <= (before.get(name) ?? -1)));
  for (const name of wrong) {
    console.log(`FAIL draw calls: ${name} ${before.get(name) ?? "missing"} -> ${after.get(name) ?? "missing"}`);
  }
  const fewer = names.filter((name) => (after.get(name) ?? Infinity) < (before.get(name) ?? -1)).length;
  const [most = "", count = 0] = [...after].sort((a, b) => b[1] - a[1])[0] ?? [];
  console.log(`draw calls: ${names.length} images, ${fewer} with fewer, ${wrong.length} with more or missing`);
  console.log(`most draw calls: ${count} in ${most}`);
  if (wrong.length) process.exitCode = 1;
}
if (failed > 0) {
  console.log(`diff images: ${diffDir}`);
  process.exitCode = 1;
}
