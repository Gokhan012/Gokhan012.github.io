// npm run baseline [-- options]  (in PowerShell the options also work without "--")
//
//   target=legacy|app   what to photograph: the finished vanilla site (default) or this app
//   set=main|scene|portfolio   main: the whole page, scene: only the 3D canvas and its labels,
//                              portfolio: only the sections below the first screen. Default: all
//   out=<folder>        default: tests/baseline/images for legacy, tests/baseline/runs/app for app
//
// target=app first builds the app with its dev routes into build-dev/.
// The page is driven through its test hooks with a frozen clock, so two runs on the same machine
// give the same images. Each set is written to its own subfolder.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";

import { freeze, type Frozen } from "./freeze.ts";
import { browserLock } from "./lock.ts";
import { serve } from "./serve.ts";

declare global {
  interface Window {
    __test: Frozen;
    /** Changes the stop. Only the app has it; the legacy page is clicked instead. */
    __go?: (stop: number) => void;
    __gl?: {
      fine(): number;
      busy(): boolean;
      face(open: boolean): void;
      pc(open: boolean): void;
      aux(view: number): void;
      ask(question: number): void;
    };
  }
}

const SETS = ["main", "scene", "portfolio"] as const;
type SetName = (typeof SETS)[number];

const options = Object.fromEntries(
  process.argv.slice(2).map((word) => {
    const at = word.indexOf("=");
    if (at < 0) throw new Error(`Unknown option "${word}", expected name=value`);
    return [word.slice(0, at).replace(/^-+/, ""), word.slice(at + 1)];
  }),
);
const target = options.target ?? "legacy";
if (target !== "legacy" && target !== "app") throw new Error(`Unknown target "${target}"`);
const sets = options.set ? SETS.filter((name) => options.set?.split(",").includes(name)) : [...SETS];
if (sets.length === 0) throw new Error(`Unknown set "${options.set ?? ""}"`);

const here = import.meta.dirname;
const fonts = join(here, "..", "fixtures", "fonts");
const defaultOut = target === "legacy" ? join(here, "images") : join(here, "runs", "app");
const out = resolve(options.out ?? defaultOut);

const DATE = Date.parse("2026-01-15T10:24:00+03:00");
const STOPS = ["board", "phone", "robot", "laptop"] as const;
const SHOTS_PER_TRANSITION = 12;
const TRANSITION_MS = 3200;
// 15 steps between two shots: shot k is taken exactly at progress k / 13.
const STEPS_PER_SHOT = 15;
const STEP = TRANSITION_MS / ((SHOTS_PER_TRANSITION + 1) * STEPS_PER_SHOT);
const REFINED = 32;
const PAGE_PART = 3000;
/** The app paths that show one set by itself. They exist only in development. */
const APP_PATH: Record<SetName, string> = { main: "", scene: "dev/scene", portfolio: "dev/portfolio" };
const SECTIONS = ["hak", "projeler", "yetenek", "deneyim", "iletisim"];
/** Leaves only the canvas and the labels the scene engine draws. */
const SCENE_ONLY =
  "body *{visibility:hidden!important}#gl,#lines,#lines *,.tag,.tag *,#hint,#hint *{visibility:visible!important}";

const views = [
  { name: "phone", viewport: { width: 430, height: 860 }, deviceScaleFactor: 2 },
  { name: "desktop", viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 },
];
type View = (typeof views)[number];
interface Settings {
  night?: boolean;
  english?: boolean;
}

const hashes = new Map<string, string>();
const drawCalls = new Map<string, number>();
let renderer = "unknown";

class Shoot {
  readonly page: Page;
  private readonly set: SetName;
  private readonly prefix: string;

  constructor(page: Page, set: SetName, prefix: string) {
    this.page = page;
    this.set = set;
    this.prefix = prefix;
  }

  settle() {
    return this.page.evaluate(() => window.__test.settle());
  }

  async advance(frames: number) {
    await this.page.evaluate(([n, step]) => window.__test.advance(n, step), [frames, STEP] as const);
  }

  private async save(name: string, take: (path: string) => Promise<Buffer>) {
    const file = `${this.set}/${this.prefix}-${name}.png`;
    const body = await take(join(out, file));
    hashes.set(file, createHash("sha256").update(body).digest("hex"));
    return file;
  }

  /** The visible first screen. */
  async screen(name: string) {
    await this.settle();
    const style = this.set === "scene" ? SCENE_ONLY : undefined;
    const file = await this.save(name, (path) => this.page.screenshot({ path, animations: "disabled", style }));
    if (this.set === "scene") drawCalls.set(file, await this.page.evaluate(() => window.__test.drawCalls()));
  }

  /** The full page in parts: Chromium repeats the top of the page in one image taller than 16384 device pixels. */
  async fullPage() {
    const [width, height] = await this.page.evaluate(() => [innerWidth, document.documentElement.scrollHeight]);
    for (let y = 0, part = 1; y < height; y += PAGE_PART, part++) {
      await this.settle();
      const clip = { x: 0, y, width, height: Math.min(PAGE_PART, height - y) };
      await this.save(`page-${part}`, (path) =>
        this.page.screenshot({ path, fullPage: true, clip, animations: "disabled" }),
      );
    }
  }

  /** One section below the first screen, without the header; the robot face is covered. */
  async section(id: string) {
    await this.settle();
    await this.save(`section-${id}`, (path) =>
      this.page.locator(`#${id}`).screenshot({
        path,
        animations: "disabled",
        style: "header{visibility:hidden!important}",
        mask: [this.page.locator("#face")],
      }),
    );
  }

  async quickView() {
    await this.page.evaluate(() => {
      document.querySelector<HTMLElement>("#iletisim .ozetac")?.click();
    });
    await this.page.locator("#ozet[open]").waitFor();
    const parts = await this.page.evaluate(() => {
      const box = document.querySelector("#ozet");
      return box ? Math.ceil(box.scrollHeight / box.clientHeight) : 0;
    });
    for (let part = 0; part < parts; part++) {
      await this.page.evaluate((n) => {
        const box = document.querySelector("#ozet");
        if (box) box.scrollTop = n * box.clientHeight;
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }, part);
      await this.settle();
      await this.save(`quick-${part + 1}`, (path) => this.page.screenshot({ path, animations: "disabled" }));
    }
  }

  /** Runs until the scene stands still and its refined image is complete. */
  async rest() {
    for (let i = 0; i < 40; i++) {
      await this.advance(15);
      await this.settle();
      if (await this.page.evaluate((n) => !window.__gl?.busy() && (window.__gl?.fine() ?? 0) >= n, REFINED)) return;
    }
    throw new Error(`${this.prefix}: the scene did not come to rest`);
  }

  async go(stop: number) {
    await this.page.evaluate((n) => {
      if (window.__go) window.__go(n);
      else document.querySelectorAll<HTMLElement>("nav a")[n]?.click();
    }, stop);
  }

  /** Scrolls through once, so lazy parts load and the parts that only run in view have drawn. */
  async scrollThrough() {
    for (let y = 0; y < (await this.page.evaluate(() => document.documentElement.scrollHeight)); y += 400) {
      await this.page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      await this.settle();
      await this.page.waitForLoadState("networkidle");
      await this.advance(3);
    }
    await this.page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await this.settle();
  }
}

/** Opens the page with frozen clocks. Nothing leaves this machine: fonts come from the fixtures. */
async function open(browser: Browser, url: string, view: View, set: SetName, settings: Settings) {
  const context = await browser.newContext({
    viewport: view.viewport,
    deviceScaleFactor: view.deviceScaleFactor,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("requestfailed", (request) => problems.push(`${request.url()} failed`));
  await context.route(
    (target) => !target.href.startsWith(url) && target.protocol.startsWith("http"),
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
  // The scene writes text on its models as soon as robot.json is there. Without this wait the text
  // sometimes gets the fallback font, depending on which file arrives first.
  await context.route("**/robot.json", async (route) => {
    await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())).then(() => undefined));
    await route.continue();
  });
  await page.addInitScript(freeze, DATE);
  await page.addInitScript(({ night, english }: Settings) => {
    if (night) localStorage.setItem("gece", "1");
    if (english) localStorage.setItem("dil", "en");
  }, settings);

  await page.goto(target === "app" ? url + APP_PATH[set] : url, { waitUntil: "networkidle" });
  if (set !== "portfolio" || target === "legacy") {
    // Asked from here: timers inside the page stand still.
    const end = Date.now() + 15_000;
    while (!(await page.evaluate(() => window.__gl !== undefined))) {
      if (Date.now() > end) throw new Error("the scene did not start");
      await page.waitForTimeout(100);
    }
  }
  await page.evaluate(() => window.__test.settle());
  return { context, page, problems };
}

type Job = (shoot: Shoot) => Promise<void>;

/** Four stops and every transition between neighbours; `page` adds the full page. */
const tour: (page: boolean) => Job = (page) => async (shoot) => {
  await shoot.rest();
  await shoot.screen(`stop-0-${STOPS[0]}`);
  for (let from = 0; from < STOPS.length; from++) {
    const to = (from + 1) % STOPS.length;
    await shoot.go(to);
    for (let shot = 1; shot <= SHOTS_PER_TRANSITION; shot++) {
      await shoot.advance(STEPS_PER_SHOT);
      await shoot.screen(`move-${from}-${to}-${String(shot).padStart(2, "0")}`);
    }
    await shoot.rest();
    if (to !== 0) await shoot.screen(`stop-${to}-${STOPS[to]}`);
  }
  if (!page) return;
  await shoot.scrollThrough();
  await shoot.rest();
  await shoot.fullPage();
};

const stops: (page: boolean) => Job = (page) => async (shoot) => {
  await shoot.rest();
  if (page) {
    await shoot.scrollThrough();
    await shoot.rest();
    await shoot.fullPage();
  }
  for (const [stop, name] of STOPS.entries()) {
    if (stop > 0) {
      await shoot.go(stop);
      await shoot.advance((SHOTS_PER_TRANSITION + 1) * STEPS_PER_SHOT);
      await shoot.rest();
    }
    await shoot.screen(`stop-${stop}-${name}`);
  }
};

/** The close views. They move all the time, so they are taken after a fixed number of frames. */
const closeViews: (page: boolean) => Job = (page) => async (shoot) => {
  const act = (name: "face" | "pc" | "aux" | "ask", value: number) =>
    shoot.page.evaluate(
      ([hook, n]) => {
        const gl = window.__gl;
        if (hook === "face") gl?.face(n === 1);
        else if (hook === "pc") gl?.pc(n === 1);
        else if (hook === "aux") gl?.aux(n);
        else gl?.ask(n);
      },
      [name, value] as const,
    );
  await shoot.rest();
  // Autoplay would leave the stop between two views.
  await shoot.page.evaluate(() => {
    document.querySelector<HTMLElement>("#play")?.click();
  });
  await shoot.go(2); // a skipped stop: this also plays the plain slide
  await shoot.advance(30);
  await shoot.screen("slide-0-2-leaving");
  await shoot.advance(60);
  await shoot.screen("slide-0-2-arriving");
  await shoot.advance(60);
  await shoot.rest();
  await act("aux", 4);
  await shoot.advance(90);
  await shoot.screen("robot-drive");
  await act("aux", 0);
  await shoot.advance(90);
  await act("face", 1);
  await shoot.advance(90);
  await shoot.screen("robot-face");
  await act("face", 0);
  await shoot.advance(60);
  await shoot.go(3);
  await shoot.advance((SHOTS_PER_TRANSITION + 1) * STEPS_PER_SHOT);
  await shoot.rest();
  await act("pc", 1);
  await shoot.advance(90);
  await shoot.screen("laptop-details");
  await act("pc", 0);
  await shoot.advance(90);
  await act("ask", 0);
  await shoot.advance(150);
  await shoot.screen("laptop-ask-working");
  await shoot.advance(700);
  await shoot.screen("laptop-ask-answer");
  await act("pc", 0);
  await shoot.advance(90);
  await act("aux", 5);
  await shoot.advance(150);
  await shoot.screen("speaker");
  if (page) await shoot.quickView();
};

const portfolio: Job = async (shoot) => {
  await shoot.scrollThrough();
  for (const id of SECTIONS) await shoot.section(id);
  await shoot.quickView();
};

const jobs: { set: SetName; name: string; settings: Settings; job: Job }[] = [
  { set: "main", name: "day", settings: {}, job: tour(true) },
  { set: "main", name: "night", settings: { night: true }, job: stops(true) },
  { set: "main", name: "english", settings: { english: true }, job: stops(true) },
  { set: "main", name: "close", settings: {}, job: closeViews(true) },
  { set: "scene", name: "day", settings: {}, job: tour(false) },
  { set: "scene", name: "night", settings: { night: true }, job: stops(false) },
  { set: "scene", name: "english", settings: { english: true }, job: stops(false) },
  { set: "scene", name: "close", settings: {}, job: closeViews(false) },
  { set: "portfolio", name: "day", settings: {}, job: portfolio },
  { set: "portfolio", name: "night", settings: { night: true }, job: portfolio },
  { set: "portfolio", name: "english", settings: { english: true }, job: portfolio },
];

async function run(browser: Browser, url: string, view: View, { set, name, settings, job }: (typeof jobs)[number]) {
  let context: BrowserContext | undefined;
  try {
    const opened = await open(browser, url, view, set, settings);
    context = opened.context;
    const { page, problems } = opened;
    const shoot = new Shoot(page, set, `${view.name}-${name}`);
    if (set !== "portfolio" || target === "legacy") {
      // The first frame asks for the room images of the other stops.
      await shoot.advance(1);
      await page.waitForLoadState("networkidle");
      await shoot.settle();
    }
    await job(shoot);
    renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
    });
    if (problems.length) throw new Error(problems.join("; "));
  } catch (error) {
    throw new Error(`${set} ${view.name} ${name}: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error,
    });
  } finally {
    await context?.close();
  }
}

const release = await browserLock("baseline");
const started = Date.now();
const root = join(here, "..", "..");
if (target === "app") {
  execFileSync(process.execPath, [join(root, "node_modules/@react-router/dev/bin.cjs"), "build"], {
    cwd: root,
    env: { ...process.env, DEV_ROUTES: "1" },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
const server = await serve(join(root, target === "app" ? "build-dev/client" : "legacy"));
const url = server.url;
const browser = await chromium.launch({
  channel: "chromium",
  args: process.env.BASELINE_SOFTWARE ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [],
});
try {
  for (const set of sets) {
    await mkdir(join(out, set), { recursive: true });
    // Only this script's own images are cleared, whatever folder was given.
    for (const name of await readdir(join(out, set))) {
      if (/^(phone|desktop)-.+\.png$/.test(name)) await rm(join(out, set, name));
    }
  }
  const queue = jobs.filter(({ set }) => sets.includes(set)).flatMap((job) => views.map((view) => ({ job, view })));
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await run(browser, url, next.view, next.job);
  };
  await Promise.all([worker(), worker(), worker()]);

  const sorted = <T>(map: Map<string, T>) => [...map].sort(([a], [b]) => (a < b ? -1 : 1));
  const calls = sorted(drawCalls).map(([name, count]) => `${String(count).padStart(4)}  ${name}`);
  if (calls.length) await writeFile(join(out, "scene", "draw-calls.txt"), `${calls.join("\n")}\n`);
  if (out === join(here, "images") && sets.length === SETS.length) {
    const lines = [
      "# Reference images made from legacy/ with `npm run baseline`. The images are not in the repo.",
      "# A GPU may round a few pixels differently in each run, so a different hash is not a failure by itself.",
      "# Judge two sets of images with `npm run baseline:compare`.",
      `browser: Chromium ${browser.version()}`,
      `renderer: ${renderer}`,
      `platform: ${process.platform} ${process.arch}`,
      `images: ${hashes.size}`,
      "",
      ...sorted(hashes).map(([name, hash]) => `${hash}  ${name}`),
      "",
      "# Draw calls of the last frame before each scene image",
      ...calls,
      "",
    ];
    await writeFile(join(here, "manifest.txt"), lines.join("\n"));
  }
  console.log(`${hashes.size} images in ${out}, ${Math.round((Date.now() - started) / 1000)} s, ${renderer}`);
} finally {
  await browser.close();
  server.close();
  await release();
}
