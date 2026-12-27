// Plays the same scenes on the legacy face and on the ported one and compares the pixels exactly.
//   npm run face:compare                 all scenes
//   npm run face:compare only=greet      scenes whose name contains "greet"
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium, type Browser } from "@playwright/test";

import type { FaceAct, FaceItem, FaceState } from "../../src/face/contract.ts";
import type { FaceResult, FaceStep } from "../../src/routes/dev-face.tsx";
import { browserLock } from "../baseline/lock.ts";
import { serve } from "../baseline/serve.ts";

const DAY = "2026-01-15T10:24:00+03:00";
// Every frame is played, but reading the pixels is slow; an earlier mistake stays visible in the later frames.
const EVERY = 7;
const EVERY_WHEN_LONG = 40;

interface Scene {
  name: string;
  steps: FaceStep[];
  date?: string;
  seed?: number;
  phone?: boolean;
  calm?: boolean;
}

const ACTS: FaceAct[] = [
  "greet",
  "dance",
  "disco",
  "coffee",
  "juggle",
  "heart",
  "bubblegum",
  "butterfly",
  "clap",
  "robotDance",
  "snowflake",
  "yawn",
];
const STATES: FaceState[] = ["waiting", "searching", "found", "sleeping"];
const ITEMS: FaceItem[] = ["can", "apple", "cup"];

const scenes: Scene[] = [
  // Every act, started as the page starts it, until it has ended by itself
  ...ACTS.map((act) => ({
    name: `act-${act}`,
    steps: [{ frames: 30 }, { stopAct: true, show: "waiting" as const, wake: true, act, frames: 560 }],
  })),
  ...STATES.map((show) => ({
    name: `state-${show}`,
    steps: [
      { show, frames: 600 },
      { show: "waiting" as const, frames: 120 },
    ],
  })),
  ...ITEMS.map((hold) => ({
    name: `item-${hold}`,
    steps: [
      { hold, show: "found" as const, frames: 260 },
      { stopAct: true, show: "waiting" as const, wake: true, frames: 90 },
    ],
  })),
  // Left alone it plays by itself, gets bored and falls asleep
  ...[1, 2, 3, 4, 5, 6, 7, 8, 23, 26, 35].map((seed) => ({ name: `alone-${seed}`, seed, steps: [{ frames: 10800 }] })),
  { name: "alone-evening", seed: 11, date: "2026-07-15T22:10:00+03:00", steps: [{ frames: 10800 }] },
  { name: "alone-night", seed: 12, date: "2026-07-15T03:10:00+03:00", steps: [{ frames: 6000 }] },
  { name: "alone-summer", seed: 14, date: "2026-07-15T14:10:00+03:00", steps: [{ frames: 6000 }] },
  { name: "new-year", seed: 13, date: "2026-12-31T23:59:48+03:00", steps: [{ frames: 1500 }] },
  {
    name: "look",
    steps: [
      { look: [0.8, -0.5], frames: 60 },
      { look: [-1, 1], frames: 60 },
      { look: [0.2, 0.1], frames: 200 },
      { lookFree: true, frames: 200 },
    ],
  },
  ...(
    [
      [0, 0],
      [-0.45, -0.1],
      [0.45, -0.1],
      [0, 0.6],
      [-0.95, 0.9],
      [0.1, -0.95],
    ] as [number, number][]
  ).map((touch, i) => ({
    name: `touch-${i}`,
    seed: 20 + i,
    steps: [
      { frames: 40 },
      { touch, frames: 150 },
      { touch, frames: 12 },
      { touch, frames: 12 },
      { touch, frames: 12 },
      { touch, frames: 12 },
      { touch, frames: 12 },
      { touch, frames: 400 },
    ],
  })),
  {
    name: "touch-asleep",
    steps: [
      { show: "sleeping", frames: 200 },
      { touch: [0.1, 0.1], frames: 300 },
    ],
  },
  {
    name: "touch-found",
    steps: [
      { hold: "apple", show: "found", frames: 80 },
      { touch: [0.45, 0], frames: 200 },
      { touch: [0, 0], frames: 200 },
    ],
  },
  {
    name: "stroke",
    steps: [
      { touch: [0, -0.5], frames: 10 },
      ...Array.from({ length: 60 }, (_, i) => ({
        look: [Math.sin(i / 4) * 0.5, -0.5] as [number, number],
        stroke: 0.12,
        frames: 4,
      })),
      { lookFree: true, frames: 400 },
    ],
  },
  { name: "phone-size", phone: true, seed: 30, steps: [{ frames: 900 }, { act: "disco", frames: 440 }] },
  {
    name: "calm",
    calm: true,
    steps: [
      { frames: 200 },
      { show: "searching", frames: 60 },
      { hold: "cup", show: "found", frames: 60 },
      { show: "waiting", act: "greet", frames: 200 },
      { touch: [0, 0], frames: 60 },
      { show: "sleeping", frames: 60 },
    ],
  },
];

const only = process.argv.find((word) => word.startsWith("only="))?.slice(5) ?? "";
const length = ({ steps }: Scene) => steps.reduce((sum, { frames }) => sum + frames, 0);
// The long ones first, so all workers end at about the same time
const chosen = scenes.filter(({ name }) => name.includes(only)).sort((a, b) => length(b) - length(a));

async function play(browser: Browser, url: string, scene: Scene): Promise<FaceResult> {
  const context = await browser.newContext({
    viewport: scene.phone ? { width: 371, height: 860 } : { width: 1000, height: 800 },
    deviceScaleFactor: 2,
    timezoneId: "Europe/Istanbul",
    reducedMotion: scene.calm ? "reduce" : "no-preference",
  });
  try {
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(scene.date ?? DAY));
    // Reading pixels back is much faster from a canvas in main memory.
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext as (kind: string, options?: object) => unknown;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value(this: HTMLCanvasElement, kind: string, options?: object) {
          return getContext.call(this, kind, kind === "2d" ? { ...options, willReadFrequently: true } : options);
        },
      });
    });
    await page.goto(`${url}dev/face`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => "__compareFace" in window);
    return await page.evaluate(
      ([steps, seed, every]) =>
        (window as unknown as { __compareFace: (s: FaceStep[], n: number, e: number) => FaceResult }).__compareFace(
          steps,
          seed,
          every,
        ),
      [scene.steps, scene.seed ?? 1, length(scene) > 3000 ? EVERY_WHEN_LONG : EVERY] as const,
    );
  } finally {
    await context.close();
  }
}

const release = await browserLock("face");
const started = Date.now();
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
execFileSync(process.execPath, [join(root, "node_modules/@react-router/dev/bin.cjs"), "build"], {
  cwd: root,
  env: { ...process.env, DEV_ROUTES: "1" },
  stdio: ["ignore", "ignore", "inherit"],
});
const server = await serve(join(root, "build-dev/client"));
const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
try {
  const queue = [...chosen];
  const worker = async () => {
    for (let scene = queue.shift(); scene; scene = queue.shift()) {
      const result = await play(browser, server.url, scene);
      const ok = !result.error && !result.different.length && !result.rates;
      if (!ok) failed++;
      const details = [
        result.error,
        ...result.different.map((d) => `step ${d.step} frame ${d.frame}: ${d.pixels} pixels, up to ${d.worst}/255`),
        result.rates ? `${result.rates} frames want another frame rate` : undefined,
      ].filter(Boolean);
      console.log(`${ok ? "ok  " : "FAIL"} ${scene.name}: ${result.compared} of ${result.frames} frames compared`);
      for (const line of details) console.log(`     ${line}`);
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
} finally {
  await browser.close();
  server.close();
  await release();
}
console.log(`${chosen.length} scenes, ${failed} failed, ${Math.round((Date.now() - started) / 1000)} s`);
if (failed) process.exitCode = 1;
