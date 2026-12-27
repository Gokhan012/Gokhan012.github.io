import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { expect, test } from "@playwright/test";

const root = "build/client";
const files = readdirSync(root, { recursive: true, encoding: "utf8" }).map((name) => name.replaceAll("\\", "/"));

test("the first route stays within the JavaScript budget", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  // Everything the page loads by itself: module preloads, scripts and imports inside inline scripts.
  const scripts = new Set(html.match(/\/assets\/[\w.-]+\.js/g));
  expect(scripts.size).toBeGreaterThan(2);
  const bytes = [...scripts].reduce((sum, name) => sum + gzipSync(readFileSync(join(root, name))).length, 0);
  console.log(`first route: ${(bytes / 1024).toFixed(1)} KB gzip in ${scripts.size} files`);
  expect(bytes).toBeLessThan(150 * 1024);
});

test("development routes are not in the build", () => {
  expect(files.filter((name) => /(^|\/)dev(\/|-)/.test(name))).toEqual([]);
});
