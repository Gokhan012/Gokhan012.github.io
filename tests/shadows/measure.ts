// node tests/shadows/measure.ts [out=<folder>] [only=phone-day,desktop-night...] [detail=0-1] [moves=no] [fade=yes] [build=no] [processor=yes]
// Draws the same moment twice: as the moving picture, and as the picture it becomes when everything stops. Reports how
// much they differ where shadows fall. Moments: the four stops and twelve frames of each transition, day and night.
// A third picture without any shadow shows where shadows fall. All numbers are brightness from 0 to 255.
//   mean     average difference per pixel
//   dark     how much darker (-) or lighter (+) the moving picture is on average
//   step     largest difference of a spot of 9x9 pixels: what the eye sees as a jump
//   fade     at the four stops: largest change of such a spot from one frame to the next while the picture settles
// Fails when a limit below is passed.
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";

import { freeze, type Frozen } from "../baseline/freeze.ts";
import { browserLock } from "../baseline/lock.ts";
import { serve } from "../baseline/serve.ts";

declare global {
  interface Window {
    __test: Frozen;
    __go?: (stop: number) => void;
  }
}
interface Hooks {
  fine(): number;
  busy(): boolean;
  still(settled: boolean, shadows: boolean, detail: number): void;
}

const options = Object.fromEntries(process.argv.slice(2).map((word) => word.split("=") as [string, string]));
const here = import.meta.dirname;
const root = join(here, "..", "..");
const out = resolve(options.out ?? join(here, "..", "baseline", "runs", "shadows"));
const STOPS = ["board", "phone", "robot", "laptop"];
const SHOTS = 12;
const STEPS = 15;
const STEP = 3200 / ((SHOTS + 1) * STEPS);
const SPOT = 4;
/**
 * `mean` and `dark` are averages over all pictures; the hard shadows before were at 9.5 and 7.8. Single pictures differ
 * more where the settled one is out of focus. Draw calls count for transitions. `step` is for the four stops, where
 * everything is sharp, and `steps` the average of the largest spots of all pictures (38.6 before). `area` is the least
 * share of the picture at a stop that must have shadows, or nothing would be compared.
 */
const LIMITS = { mean: 5, dark: 2, calls: 90, fade: 8, step: 40, steps: 22, area: 0.005 };
const SCENE_ONLY = "body *{visibility:hidden!important}#gl{visibility:visible!important}";
const views = {
  phone: { viewport: { width: 430, height: 860 }, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 },
};
const jobs = (["phone", "desktop"] as const)
  .flatMap((view) =>
    [false, true].map((night) => ({
      view,
      night,
      name: `${view}-${night ? "night" : "day"}`,
    })),
  )
  .filter(({ name }) => !options.only || options.only.split(",").includes(name));

interface Result {
  name: string;
  /** Share of the picture where shadows fall. */
  area: number;
  mean: number;
  dark: number;
  step: number;
  at: [number, number];
  /** Draw calls of the moving picture. */
  calls: number;
  fade: number;
  fadeAt: string;
}

/** Brightness of every pixel, and the same averaged over a spot around it. */
async function read(file: Buffer) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const light = new Float32Array(width * height);
  for (let i = 0; i < light.length; i++) {
    light[i] = 0.2126 * (data[i * 3] ?? 0) + 0.7152 * (data[i * 3 + 1] ?? 0) + 0.0722 * (data[i * 3 + 2] ?? 0);
  }
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += light[y * width + x] ?? 0;
      sums[(y + 1) * (width + 1) + x + 1] = (sums[y * (width + 1) + x + 1] ?? 0) + row;
    }
  }
  const spot = new Float32Array(width * height);
  for (let y = SPOT; y < height - SPOT; y++) {
    for (let x = SPOT; x < width - SPOT; x++) {
      const at = (px: number, py: number) => sums[py * (width + 1) + px] ?? 0;
      const [l, t, r, b] = [x - SPOT, y - SPOT, x + SPOT + 1, y + SPOT + 1];
      spot[y * width + x] = (at(r, b) - at(l, b) - at(r, t) + at(l, t)) / (2 * SPOT + 1) ** 2;
    }
  }
  return { width, height, light, spot };
}

async function compare(moving: Buffer, settled: Buffer, lit: Buffer) {
  const [a, b, c] = await Promise.all([read(moving), read(settled), read(lit)]);
  let count = 0;
  let sum = 0;
  let signed = 0;
  let step = 0;
  let at: [number, number] = [0, 0];
  for (let i = 0; i < b.light.length; i++) {
    const shade = (c.spot[i] ?? 0) - (b.spot[i] ?? 0);
    if (shade < 6) continue;
    const difference = (a.light[i] ?? 0) - (b.light[i] ?? 0);
    count++;
    sum += Math.abs(difference);
    signed += difference;
    const jump = Math.abs((a.spot[i] ?? 0) - (b.spot[i] ?? 0));
    if (jump > step) {
      step = jump;
      at = [i % b.width, Math.floor(i / b.width)];
    }
  }
  return {
    area: count / b.light.length,
    mean: sum / Math.max(1, count),
    dark: signed / Math.max(1, count),
    step,
    at,
  };
}

const gl = (page: Page) =>
  page.evaluate(() => {
    const hooks = (window as unknown as { __gl: Hooks }).__gl;
    return !hooks.busy() && hooks.fine() >= 32;
  });

async function run(url: string, { view, night, name }: (typeof jobs)[number]): Promise<Result[]> {
  const context = await browser.newContext(views[view]);
  const page = await context.newPage();
  // Models that are not drawn at all would count as "no difference".
  const problems: string[] = [];
  page.on("console", (message) => {
    if (/INVALID_|shader error/.test(message.text())) problems.push(message.text());
  });
  await page.addInitScript(freeze, Date.parse("2026-01-15T10:24:00+03:00"));
  if (night)
    await page.addInitScript(() => {
      localStorage.setItem("gece", "1");
    });
  // The shadows for devices without a graphics card, drawn by the graphics card all the same.
  if (options.processor === "yes") {
    await page.addInitScript(() => {
      const { prototype } = WebGL2RenderingContext;
      const { getParameter } = prototype;
      const UNMASKED_RENDERER = 0x9246;
      prototype.getParameter = function (name: number): unknown {
        return name === UNMASKED_RENDERER ? "SwiftShader" : getParameter.call(this, name);
      };
    });
  }
  await page.goto(`${url}dev/scene`, { waitUntil: "networkidle" });
  for (let i = 0; !(await page.evaluate(() => "__gl" in window)); i++) {
    if (i > 150) throw new Error("the scene did not start");
    await page.waitForTimeout(100);
  }
  const advance = (frames: number, ms = STEP) =>
    page.evaluate(
      ([n, step]) => {
        window.__test.advance(n, step);
      },
      [frames, ms] as const,
    );
  const rest = async () => {
    for (let i = 0; i < 40; i++) {
      await advance(15);
      await page.evaluate(() => window.__test.settle());
      if (await gl(page)) return;
    }
    throw new Error("no rest");
  };
  const detail = Number(options.detail ?? 1);
  const picture = async () => {
    await page.evaluate(() => window.__test.settle());
    return page.screenshot({ animations: "disabled", style: SCENE_ONLY });
  };
  const shoot = async (moment: string): Promise<Result> => {
    const take = async (kind: string, settled: boolean, shadows: boolean) => {
      const calls = await page.evaluate(
        ([a, b, detail]) => {
          const hooks = (window as unknown as { __gl: Hooks }).__gl;
          // Twice, because the mirror in the floor is drawn in every second moving picture.
          const start = window.__test.drawCalls();
          hooks.still(false, b, detail);
          const middle = window.__test.drawCalls();
          hooks.still(a, b, detail);
          return Math.max(middle - start, window.__test.drawCalls() - middle);
        },
        [settled, shadows, detail] as const,
      );
      const file = await picture();

      if (shadows) await writeFile(join(out, `${name}-${moment}-${kind}.png`), file);
      return { file, calls };
    };
    const moving = await take("moving", false, true);
    const settled = await take("settled", true, true);
    const { file: lit } = await take("lit", true, false);
    let fade = 0;
    let fadeAt = "";
    if (options.fade === "yes" && moment.startsWith("stop")) {
      // Time nearly stands still here: lamps that go out and blinking eyes are no shadows.
      await advance(1, 0.01);
      await page.evaluate((detail) => {
        (window as unknown as { __gl: Hooks }).__gl.still(false, true, detail);
      }, detail);
      let before = await picture();
      for (let pass = 1; pass <= 33; pass++) {
        await advance(1, 0.01);
        const after = await picture();
        const change = await compare(before, after, lit);
        if (change.step > fade) {
          fade = change.step;
          fadeAt = `${pass}:${change.at.join(",")}`;
        }
        before = after;
      }
    }
    return {
      name: `${name}-${moment}`,
      ...(await compare(moving.file, settled.file, lit)),
      calls: moving.calls,
      fade,
      fadeAt,
    };
  };
  const results: Result[] = [];
  await rest();
  if (problems[0]) throw new Error(problems[0].slice(0, 3000));
  for (let from = 0; from < 4; from++) {
    results.push(await shoot(`stop-${from}-${STOPS[from] ?? ""}`));
    const to = (from + 1) % 4;
    await page.evaluate((n) => window.__go?.(n), to);
    for (let k = 1; k <= SHOTS; k++) {
      await advance(STEPS);
      if (options.moves === "no") continue;
      results.push(await shoot(`move-${from}-${to}-${String(k).padStart(2, "0")}`));
    }
    await rest();
  }
  if (problems[0]) throw new Error(problems[0].slice(0, 3000));
  await context.close();
  return results;
}

const release = await browserLock("shadows");
if (options.build !== "no") {
  execFileSync(process.execPath, [join(root, "node_modules/@react-router/dev/bin.cjs"), "build"], {
    cwd: root,
    env: { ...process.env, DEV_ROUTES: "1" },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
const server = await serve(join(root, "build-dev/client"));
const browser = await chromium.launch({ channel: "chromium" });
try {
  await mkdir(out, { recursive: true });
  const results = (await Promise.all(jobs.map((job) => run(server.url, job)))).flat();
  const line = (r: Result) =>
    `${r.name.padEnd(34)} mean ${r.mean.toFixed(2).padStart(6)}  dark ${r.dark.toFixed(2).padStart(7)}  step ${r.step.toFixed(1).padStart(5)} at ${r.at.join(",")}  ${r.calls} draw calls  fade ${r.fade.toFixed(1)} ${r.fadeAt} area ${(r.area * 100).toFixed(0)}%`;
  const average = (of: Result[], key: "mean" | "dark" | "step") => of.reduce((sum, r) => sum + r[key], 0) / of.length;
  const most = (key: "calls" | "fade") => Math.max(...results.map((r) => r[key]));
  const groups = jobs.flatMap(({ name }) =>
    ["stop-0", "stop-1", "stop-2", "stop-3", "move-0-1", "move-1-2", "move-2-3", "move-3-0"].map((part) => {
      const of = results.filter((r) => r.name.startsWith(`${name}-${part}`));
      if (of.length === 0) return "";
      return `${`${name} ${part}`.padEnd(24)} mean ${average(of, "mean").toFixed(2).padStart(6)}  dark ${average(of, "dark").toFixed(2).padStart(7)}  largest step ${Math.max(
        ...of.map((r) => r.step),
      )
        .toFixed(1)
        .padStart(5)}`;
    }),
  );
  const all = `all: mean ${average(results, "mean").toFixed(2)}, dark ${average(results, "dark").toFixed(2)}, largest step ${Math.max(...results.map((r) => r.step)).toFixed(1)}, average step ${average(results, "step").toFixed(1)}, largest fade ${most("fade").toFixed(1)}, most draw calls ${most("calls")}`;
  await writeFile(join(out, "numbers.txt"), [...results.map(line), "", ...groups, all, ""].join("\n"));
  console.log([...groups, all].filter(Boolean).join("\n"));
  const over = results.filter((r) =>
    r.name.includes("-move-")
      ? r.calls > LIMITS.calls
      : r.fade > LIMITS.fade || r.step > LIMITS.step || r.area < LIMITS.area,
  );
  for (const r of over) console.log(`FAIL ${line(r)}`);
  const far =
    average(results, "step") > LIMITS.steps ||
    average(results, "mean") > LIMITS.mean ||
    Math.abs(average(results, "dark")) > LIMITS.dark;
  if (far) console.log("FAIL the moving pictures do not look like the settled ones");
  if (far || over.length) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
  await release();
}
