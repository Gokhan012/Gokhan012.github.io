// npm run baseline [output folder]
// Recreates the reference screenshots from legacy/. The page is driven through its own test hooks
// with a frozen clock, so two runs on the same machine give the same images.
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { chromium, type Browser } from "@playwright/test";

import { freeze, type Frozen } from "./freeze.ts";
import { serve } from "./serve.ts";

declare global {
  interface Window {
    __test: Frozen;
    __gl?: { fine: () => number; busy: () => boolean };
  }
}

const here = import.meta.dirname;
const fonts = join(here, "..", "fixtures", "fonts");
const defaultOut = join(here, "images");
const out = resolve(process.argv[2] ?? defaultOut);

const DATE = Date.parse("2026-01-15T10:24:00+03:00");
const STOPS = ["board", "phone", "robot", "laptop"] as const;
const SHOTS_PER_TRANSITION = 12;
const TRANSITION_MS = 3200;
// 15 steps between two shots: shot k is taken exactly at progress k / 13.
const STEPS_PER_SHOT = 15;
const STEP = TRANSITION_MS / ((SHOTS_PER_TRANSITION + 1) * STEPS_PER_SHOT);
const REFINED = 32;
const PAGE_PART = 3000;

const views = [
  { name: "phone", viewport: { width: 430, height: 860 }, deviceScaleFactor: 2 },
  { name: "desktop", viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 },
];

const images = new Map<string, string>();

async function capture(browser: Browser, url: string, view: (typeof views)[number]): Promise<string> {
  const context = await browser.newContext({
    viewport: view.viewport,
    deviceScaleFactor: view.deviceScaleFactor,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
  });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("requestfailed", (request) => problems.push(`${request.url()} failed`));

  // Nothing leaves this machine: fonts come from the fixtures, every other host is refused.
  await context.route(
    (target) => !target.href.startsWith(url),
    async (route) => {
      const target = new URL(route.request().url());
      if (target.host === "fonts.googleapis.com") {
        await route.fulfill({ path: join(fonts, "fonts.css"), contentType: "text/css" });
      } else if (target.host === "fonts.gstatic.com") {
        const name = target.pathname.split("/").at(-1) ?? "";
        const headers = { "access-control-allow-origin": "*" };
        await route.fulfill({ path: join(fonts, name), contentType: "font/woff2", headers });
      } else await route.abort();
    },
  );
  await page.addInitScript(freeze, DATE);

  const settle = () => page.evaluate(() => window.__test.settle());
  const advance = async (frames: number) => {
    await page.evaluate(([n, step]) => window.__test.advance(n, step), [frames, STEP] as const);
  };
  const shoot = async (name: string, clip?: { x: number; y: number; width: number; height: number }) => {
    await settle();
    const file = `${view.name}-${name}.png`;
    const body = await page.screenshot({ path: join(out, file), fullPage: !!clip, clip, animations: "disabled" });
    images.set(file, createHash("sha256").update(body).digest("hex"));
  };
  /** Runs until the scene stands still and its refined image is complete. */
  const rest = async () => {
    for (let i = 0; i < 40; i++) {
      await advance(15);
      await settle();
      if (await page.evaluate((n) => !window.__gl?.busy() && (window.__gl?.fine() ?? 0) >= n, REFINED)) return;
    }
    throw new Error(`${view.name}: the scene did not come to rest`);
  };

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__gl !== undefined, undefined, { polling: 100 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // The first frame asks for the room images of the other stops.
  await advance(1);
  await page.waitForLoadState("networkidle");
  await settle();

  await rest();
  await shoot(`stop-0-${STOPS[0]}`);
  for (let from = 0; from < STOPS.length; from++) {
    const to = (from + 1) % STOPS.length;
    await page.evaluate((n) => document.querySelectorAll<HTMLElement>("nav a")[n]?.click(), to);
    for (let shot = 1; shot <= SHOTS_PER_TRANSITION; shot++) {
      await advance(STEPS_PER_SHOT);
      await shoot(`move-${from}-${to}-${String(shot).padStart(2, "0")}`);
    }
    await rest();
    if (to !== 0) await shoot(`stop-${to}-${STOPS[to]}`);
  }

  // Scroll through once so lazy images load and the parts that only run in view have drawn.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += view.viewport.height / 2) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
    await settle();
    await advance(3);
  }
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await settle();
  await rest();
  // In parts: Chromium repeats the top of the page in one image taller than 16384 device pixels.
  const { width } = view.viewport;
  for (let y = 0, part = 1; y < height; y += PAGE_PART, part++) {
    await shoot(`page-${part}`, { x: 0, y, width, height: Math.min(PAGE_PART, height - y) });
  }

  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
  });
  await context.close();
  if (problems.length) throw new Error(`${view.name}: ${problems.join("; ")}`);
  return renderer;
}

await mkdir(out, { recursive: true });
// Only this script's own images are cleared, whatever folder was given.
for (const name of await readdir(out)) if (/^(phone|desktop)-.+\.png$/.test(name)) await rm(join(out, name));
const started = Date.now();
const server = await serve(join(here, "..", "..", "legacy"));
const browser = await chromium.launch({
  channel: "chromium",
  args: process.env.BASELINE_SOFTWARE ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [],
});
try {
  const renderers = await Promise.all(views.map((view) => capture(browser, server.url, view)));
  const lines = [
    "# Reference images made from legacy/ with `npm run baseline`. The images are not in the repo.",
    "# A GPU may round a few pixels differently in each run, so a different hash is not a failure by itself.",
    "# Judge two sets of images with `npm run baseline:compare`.",
    `browser: Chromium ${browser.version()}`,
    `renderer: ${[...new Set(renderers)].join(" | ")}`,
    `platform: ${process.platform} ${process.arch}`,
    `images: ${images.size}`,
    "",
    ...[...images].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, hash]) => `${hash}  ${name}`),
    "",
  ].join("\n");
  const manifest = join(here, "manifest.txt");
  if (out === defaultOut) await writeFile(manifest, lines);
  else {
    const known = await readFile(manifest, "utf8").catch(() => "");
    const same = [...images].filter(([name, hash]) => known.includes(`${hash}  ${name}`)).length;
    console.log(`${same} of ${images.size} hashes match manifest.txt`);
  }
  console.log(`${images.size} images in ${out}, ${Math.round((Date.now() - started) / 1000)} s, ${renderers[0]}`);
} finally {
  await browser.close();
  server.close();
}
