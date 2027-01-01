// node tests/speed/measure.ts <name>=<build folder> [<name>=<build folder>...] [runs=3] [night=1]
// Opens each build as a phone on a slow connection with an empty cache and prints the median of the runs:
//   text    the title and the introduction are painted
//   fonts   their own fonts are there
//   scene   the 3D scene is built and its first light goes on
//   ready   the opening is over
//   KB      everything that was downloaded until then and one second later
// The processor is slowed down four times and the line has 1.6 Mbit/s and 150 ms, as Lighthouse does for phones.
// The server compresses text as GitHub Pages does. It is not an iPhone: compare only numbers from the same machine.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

import { chromium, type Browser } from "@playwright/test";

import { browserLock } from "../baseline/lock.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const TEXT = new Set([".html", ".js", ".css", ".json", ".txt", ".svg"]);

const words = process.argv.slice(2).map((word) => word.split("=") as [string, string]);
const runs = Number(words.find(([name]) => name === "runs")?.[1] ?? 3);
const night = words.some(([name]) => name === "night");
const builds = words.filter(([name]) => name !== "runs" && name !== "night");

async function serve(folder: string) {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://local").pathname);
    const file = join(resolve(folder), extname(path) ? path : join(path, "index.html"));
    readFile(file).then(
      (body) => {
        const type = extname(file);
        const headers: Record<string, string> = {
          "content-type": TYPES[type] ?? "application/octet-stream",
          "cache-control": "max-age=600",
        };
        if (TEXT.has(type)) headers["content-encoding"] = "gzip";
        response.writeHead(200, headers).end(TEXT.has(type) ? gzipSync(body, { level: 6 }) : body);
      },
      () => response.writeHead(404).end(),
    );
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/` };
}

interface Times {
  text: number;
  fonts: number;
  scene: number;
  ready: number;
}

async function visit(browser: Browser, url: string) {
  const context = await browser.newContext({
    viewport: { width: 430, height: 860 },
    deviceScaleFactor: 2,
    hasTouch: true,
    locale: "tr-TR",
  });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const names = new Map<string, string>();
  const sizes = new Map<string, number>();
  session.on("Network.requestWillBeSent", ({ requestId, request }) => names.set(requestId, request.url));
  session.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
    sizes.set(new URL(names.get(requestId) ?? url).pathname, encodedDataLength);
  });
  await page.addInitScript((night) => {
    if (night) localStorage.setItem("gece", "1");
    const times: Partial<Times> = {};
    Object.assign(window, { __times: times });
    const look = () => {
      const now = performance.now();
      // The text is in the HTML; the first paint shows it.
      const paint = performance.getEntriesByName("first-contentful-paint")[0];
      if (paint && document.querySelector("#kart h1")) times.text ??= paint.startTime;
      const own = ['700 60px "Saira Condensed"', "400 19px Saira"];
      if (document.body && own.every((font) => document.fonts.check(font, "Gökhan ğış"))) times.fonts ??= now;
      const canvas = document.querySelector("#gl");
      if (canvas && /rising|ready/.test(canvas.className)) times.scene ??= now;
      if (canvas && /ready/.test(canvas.className)) times.ready ??= now;
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, night);
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => (window as unknown as { __times: Times }).__times.ready, undefined, {
    timeout: 90_000,
  });
  await page.waitForTimeout(1000);
  const times = await page.evaluate(() => (window as unknown as { __times: Times }).__times);
  await context.close();
  return { times, sizes };
}

const median = (values: number[]) => values.toSorted((a, b) => a - b)[values.length >> 1] ?? NaN;

const release = await browserLock("speed");
const browser = await chromium.launch({ channel: "chromium" });
try {
  const servers = await Promise.all(builds.map(async ([name, folder]) => ({ name, ...(await serve(folder)) })));
  const results = new Map<string, Awaited<ReturnType<typeof visit>>[]>();
  // In turns, so a slow moment of the machine does not hit one build only.
  for (let run = 0; run < runs; run++) {
    for (const { name, url } of servers) results.set(name, [...(results.get(name) ?? []), await visit(browser, url)]);
  }
  for (const [name, all] of results) {
    const time = (key: keyof Times) => `${(median(all.map(({ times }) => times[key])) / 1000).toFixed(2)} s`;
    const total = median(all.map(({ sizes }) => [...sizes.values()].reduce((sum, size) => sum + size, 0)));
    console.log(
      `${name}: text ${time("text")}, fonts ${time("fonts")}, scene ${time("scene")}, ready ${time("ready")}, ${(total / 1024).toFixed(0)} KB in ${all[0]?.sizes.size ?? 0} files`,
    );
    const list = [...(all[0]?.sizes ?? [])].sort((a, b) => b[1] - a[1]);
    console.log(list.map(([file, size]) => `  ${(size / 1024).toFixed(1).padStart(6)}  ${file}`).join("\n"));
  }
  for (const { server } of servers) {
    server.closeAllConnections();
    server.close();
  }
} finally {
  await browser.close();
  await release();
}
