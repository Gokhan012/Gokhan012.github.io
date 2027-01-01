// node tests/speed/memory.ts [build=build/client] [night=1]
// Graphics memory of the 3D scene on a phone (430x932, scale factor 3): every texture and render target with size,
// format and megabytes, and the peak of each transition. Counted from the WebGL calls of the page, so it is what the
// page asks for; drivers round up and keep more. The picture of the canvas itself is worked out from its settings.
import { chromium } from "@playwright/test";

import { browserLock } from "../baseline/lock.ts";
import { serve } from "../baseline/serve.ts";

interface Entry {
  kind: string;
  size: string;
  format: string;
  bytes: number;
  from: string;
}
interface MemoryWindow {
  __memory: { live(): Entry[]; total(): number; peak(): number; restart(): void; canvases(): Entry[] };
}

const words = new Map(process.argv.slice(2).map((word) => word.split("=") as [string, string]));

/** Runs in the page before any of its scripts. */
function watch(night: boolean) {
  if (night) localStorage.setItem("gece", "1");
  const proto = WebGL2RenderingContext.prototype;
  const gl = proto as unknown as Record<string, number>;
  const real = proto as unknown as Record<string, (this: WebGL2RenderingContext, ...given: never[]) => unknown>;
  const names = new Map<number, string>();
  for (const name of ["RGBA", "RGB", "RGBA8", "RGB8", "SRGB8_ALPHA8", "RGBA16F", "RGBA32F", "R8", "RG8", "ALPHA", "LUMINANCE", "DEPTH_COMPONENT16", "DEPTH_COMPONENT24", "DEPTH_COMPONENT32F", "DEPTH24_STENCIL8", "DEPTH_STENCIL", "R11F_G11F_B10F", "RGB565"]) {
    if (gl[name] !== undefined) names.set(gl[name], name);
  }
  const perPixel = (format: string, type?: number) => {
    if (/16F/.test(format)) return 8;
    if (/32F/.test(format) && format.startsWith("RGBA")) return 16;
    if (/^(R8|ALPHA|LUMINANCE)$/.test(format)) return 1;
    if (/16$|565|RG8/.test(format)) return 2;
    if (type === gl.HALF_FLOAT) return 8;
    if (type === gl.FLOAT) return 16;
    return 4; // three bytes per pixel are stored as four
  };
  const entries = new Map<object, Entry & { levels: Map<string, number>; mips: boolean }>();
  let peak = 0;
  const total = () => {
    let sum = 0;
    for (const { bytes } of entries.values()) sum += bytes;
    return sum;
  };
  const grown = () => {
    peak = Math.max(peak, total());
  };
  const origin = () =>
    (new Error().stack ?? "")
      .split("\n")
      .slice(3)
      .map((line) => /at (?:new )?([\w$.]+)/.exec(line)?.[1] ?? "")
      .filter((name) => name && !/^(h|d|e|t|n|i|o|r|s|a|l|u|c)$/.test(name))
      .slice(0, 5)
      .join(" < ");
  const wrap = (name: string, before: ((given: unknown[], context: WebGL2RenderingContext) => void) | undefined, after?: (given: unknown[], result: unknown) => void) => {
    const original = real[name];
    if (!original) return;
    real[name] = function (...given) {
      before?.(given, this);
      const result = original.apply(this, given);
      after?.(given, result);
      return result;
    };
  };
  const bound = new Map<string, object | null>();
  let unit = 0;
  let renderbuffer: object | null = null;
  const buffers = new Map<unknown, object | null>();
  const make = (kind: string) => (_: unknown, result: unknown) => {
    entries.set(result as object, { kind, size: "", format: "", bytes: 0, from: origin(), levels: new Map(), mips: false });
  };
  const drop = (given: unknown[]) => {
    if (given[0]) entries.delete(given[0]);
  };
  wrap("createTexture", undefined, make("texture"));
  wrap("createRenderbuffer", undefined, make("renderbuffer"));
  wrap("createBuffer", undefined, make("buffer"));
  for (const name of ["deleteTexture", "deleteRenderbuffer", "deleteBuffer"]) wrap(name, drop);
  wrap("activeTexture", ([next]) => (unit = next as number));
  wrap("bindTexture", ([target, texture]) => bound.set(`${unit}|${String(target)}`, texture as object | null));
  const faceTarget = (target: number) =>
    target >= (gl.TEXTURE_CUBE_MAP_POSITIVE_X ?? 0) && target < (gl.TEXTURE_CUBE_MAP_POSITIVE_X ?? 0) + 6 ? gl.TEXTURE_CUBE_MAP : target;
  const textureAt = (target: number) => entries.get(bound.get(`${unit}|${faceTarget(target)}`) ?? {});
  const sum = (entry: Entry & { levels: Map<string, number>; mips: boolean }) => {
    let bytes = 0;
    for (const level of entry.levels.values()) bytes += level;
    entry.bytes = Math.round(bytes * (entry.mips ? 4 / 3 : 1));
    grown();
  };
  wrap("texImage2D", (given) => {
    const entry = textureAt(given[0] as number);
    if (!entry) return;
    const [target, level, inner] = given as number[];
    const source = given.length <= 6 ? (given[5] as { width: number; height: number; naturalWidth?: number }) : undefined;
    const width = source ? source.naturalWidth || source.width : (given[3] as number);
    const height = source ? source.height : (given[4] as number);
    const type = (source ? given[4] : given[7]) as number;
    const format = names.get(inner ?? 0) ?? String(inner);
    if (level === 0) Object.assign(entry, { size: `${width}x${height}`, format: format + (type === gl.HALF_FLOAT ? " half float" : "") });
    entry.levels.set(`${target}|${level}`, width * height * perPixel(format, type));
    sum(entry);
  });
  wrap("texStorage2D", (given) => {
    const [target = 0, levels = 1, inner = 0, width = 0, height = 0] = given as number[];
    const entry = textureAt(target);
    if (!entry) return;
    const format = names.get(inner) ?? String(inner);
    Object.assign(entry, { size: `${width}x${height}`, format, mips: levels > 1 });
    entry.levels.set("0", width * height * perPixel(format) * (target === gl.TEXTURE_CUBE_MAP ? 6 : 1));
    sum(entry);
  });
  wrap("generateMipmap", ([target]) => {
    const entry = textureAt(target as number);
    if (!entry) return;
    entry.mips = true;
    sum(entry);
  });
  wrap("bindRenderbuffer", ([, next]) => (renderbuffer = next as object | null));
  const storage = (samples: number, inner: number, width: number, height: number) => {
    const entry = entries.get(renderbuffer ?? {});
    if (!entry) return;
    const format = names.get(inner) ?? String(inner);
    Object.assign(entry, {
      size: `${width}x${height}${samples ? ` x${samples} samples` : ""}`,
      format,
      bytes: width * height * perPixel(format) * Math.max(1, samples),
    });
    grown();
  };
  wrap("renderbufferStorage", ([, inner, width, height]) => storage(0, inner as number, width as number, height as number));
  wrap("renderbufferStorageMultisample", ([, samples, inner, width, height]) =>
    storage(samples as number, inner as number, width as number, height as number),
  );
  wrap("bindBuffer", ([target, buffer]) => buffers.set(target, buffer as object | null));
  wrap("bufferData", ([target, data]) => {
    const entry = entries.get(buffers.get(target) ?? {});
    if (!entry) return;
    entry.bytes = typeof data === "number" ? data : (data as ArrayBufferView).byteLength;
    grown();
  });

  const drawn = new Set<HTMLCanvasElement>();
  const getContext = HTMLCanvasElement.prototype.getContext as (...given: unknown[]) => unknown;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...given: unknown[]) {
    if (given[0] === "2d") drawn.add(this);
    return getContext.apply(this, given);
  } as typeof HTMLCanvasElement.prototype.getContext;
  (window as unknown as MemoryWindow).__memory = {
    live: () => [...entries.values()].map(({ kind, size, format, bytes, from, mips }) => ({ kind, size, format: format + (mips ? " + mipmaps" : ""), bytes, from })),
    total,
    peak: () => peak,
    restart: () => {
      peak = total();
    },
    canvases: () => [...drawn].map((canvas) => ({ kind: "2D canvas", size: `${canvas.width}x${canvas.height}`, format: "", bytes: canvas.width * canvas.height * 4, from: "" })),
  };
}

const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1).padStart(6);
const release = await browserLock("memory");
const served = await serve(words.get("build") ?? "build/client");
const browser = await chromium.launch({ channel: "chromium" });
try {
  const context = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: "tr-TR" });
  const page = await context.newPage();
  await page.addInitScript(watch, words.has("night"));
  await page.goto(served.url);
  await page.waitForSelector("#gl[class*=ready]", { timeout: 60_000 });
  await page.locator("#play").click();
  await page.waitForTimeout(2500);
  const ask = <T>(question: (memory: MemoryWindow["__memory"]) => T) => page.evaluate(`(${question.toString()})(window.__memory)`) as Promise<T>;
  const canvas = await page.evaluate(() => {
    const element = document.querySelector<HTMLCanvasElement>("#gl");
    const settings = element?.getContext("webgl2")?.getContextAttributes();
    return { width: element?.width ?? 0, height: element?.height ?? 0, antialias: settings?.antialias ?? false, depth: settings?.depth ?? false };
  });
  const pixels = canvas.width * canvas.height;
  // Two pictures to swap, and with smooth edges four samples of colour and depth on top.
  const own = pixels * 4 * 2 + (canvas.antialias ? pixels * 4 * (4 + (canvas.depth ? 4 : 0)) : canvas.depth ? pixels * 4 : 0);
  console.log(`canvas ${canvas.width}x${canvas.height}, antialias ${canvas.antialias}: about ${mb(own).trim()} MB of its own`);

  const report = async (title: string) => console.log(`${title.padEnd(34)} now ${mb((await ask((m) => m.total())) + own)} MB, peak ${mb((await ask((m) => m.peak())) + own)} MB`);
  await report("opening and board at rest");
  const stops = page.locator("#duraklar a");
  const way: [string, number][] = [["board > phone", 1], ["phone > robot", 2], ["robot > laptop", 3], ["laptop > robot", 2], ["robot > phone", 1], ["phone > board", 0], ["board > robot (one left out)", 2], ["robot > board (one left out)", 0], ["board > laptop", 3], ["laptop > board", 0]];
  for (const [name, stop] of way) {
    await ask((m) => m.restart());
    await stops.nth(stop).click();
    await page.waitForTimeout(700);
    await ask((m) => m.restart());
    await page.waitForTimeout(1200);
    const moving = (await ask((m) => m.peak())) + own;
    await page.waitForTimeout(2700);
    console.log(`  moving ${mb(moving)} MB`);
    await report(name);
  }

  const groups = new Map<string, Entry & { count: number }>();
  const all = [...(await ask((m) => m.live())), ...(await ask((m) => m.canvases()))];
  for (const entry of all) {
    const key = entry.kind === "buffer" ? "buffer" : `${entry.kind}|${entry.size}|${entry.format}`;
    const group = groups.get(key);
    if (group) {
      group.count++;
      group.bytes += entry.bytes;
    } else groups.set(key, { ...entry, ...(entry.kind === "buffer" && { size: "geometry", format: "" }), count: 1 });
  }
  console.log("\n    MB  count  what");
  for (const group of [...groups.values()].sort((a, b) => b.bytes - a.bytes)) {
    if (group.bytes > 20_000) console.log(`${mb(group.bytes)}  ${String(group.count).padStart(5)}  ${group.kind} ${group.size} ${group.format}`);
  }
  const kind = (name: string) => all.filter((entry) => entry.kind === name).reduce((bytes, entry) => bytes + entry.bytes, 0);
  console.log(`\ntextures ${mb(kind("texture"))}, renderbuffers ${mb(kind("renderbuffer"))}, geometry ${mb(kind("buffer"))}, canvas ${mb(own)}, 2D canvases (main memory) ${mb(kind("2D canvas"))}`);
} finally {
  await browser.close();
  served.close();
  await release();
}
