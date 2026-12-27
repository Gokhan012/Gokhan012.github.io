// npm run baseline:compare <expected folder> <actual folder>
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
if (failed > 0) {
  console.log(`diff images: ${diffDir}`);
  process.exitCode = 1;
}
