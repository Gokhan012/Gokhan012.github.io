// node tests/shadows/frame-time.ts <name>=<build folder with dev routes> [...] [slow=4]
// Time for one moving picture in the middle of every transition: until the script is done, and until the graphics card
// is done too. Builds take turns, so a busy moment of the computer hits all of them.
// Compare only numbers from the same machine; it is not an iPhone.
import { chromium } from "@playwright/test";

import { freeze, type Frozen } from "../baseline/freeze.ts";
import { browserLock } from "../baseline/lock.ts";
import { serve } from "../baseline/serve.ts";

declare global {
  interface Window {
    __test: Frozen;
    __go?: (stop: number) => void;
  }
}

const words = process.argv.slice(2).map((word) => word.split("=") as [string, string]);
const option = (name: string) => words.find(([key]) => key === name)?.[1];
const builds = words.filter(([name]) => name !== "slow");
const slow = Number(option("slow") ?? 1);
const middle = (values: number[], share = 0.5) =>
  [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * share)] ?? 0;

const release = await browserLock("frame time");
const browser = await chromium.launch({ channel: "chromium" });
try {
  const servers = await Promise.all(builds.map(([, folder]) => serve(folder)));
  const pages = [];
  for (const server of servers) {
    const context = await browser.newContext({
      viewport: { width: 430, height: 932 },
      deviceScaleFactor: 3,
    });
    const page = await context.newPage();
    await page.addInitScript(freeze, Date.parse("2026-01-15T10:24:00+03:00"));
    await page.addInitScript(() => {
      const counts = { vertices: 0 };
      Object.assign(window, { __counts: counts });
      const { prototype } = WebGL2RenderingContext;
      const { drawElements, drawElementsInstanced } = prototype;
      prototype.drawElements = function (mode, count, type, offset) {
        counts.vertices += count;
        drawElements.call(this, mode, count, type, offset);
      };
      prototype.drawElementsInstanced = function (mode, count, type, offset, instances) {
        counts.vertices += count * instances;
        drawElementsInstanced.call(this, mode, count, type, offset, instances);
      };
    });
    await page.goto(`${server.url}dev/scene`, { waitUntil: "networkidle" });
    while (!(await page.evaluate(() => "__gl" in window))) await page.waitForTimeout(100);
    await page.evaluate(() => {
      window.__test.advance(400, 16.4);
    });
    const session = await context.newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: slow });
    pages.push(page);
  }
  for (let from = 0; from < 4; from++) {
    const all = builds.map(() => ({
      script: [] as number[],
      done: [] as number[],
      calls: 0,
      vertices: 0,
    }));
    for (const page of pages) await page.evaluate((to) => window.__go?.(to), (from + 1) % 4);
    for (let round = 0; round < 13; round++) {
      for (const [i, page] of pages.entries()) {
        const times = await page.evaluate(() => {
          const real = () => new Event("x").timeStamp;
          const gl = (document.querySelector("#gl") as HTMLCanvasElement).getContext("webgl2");
          const counts = (window as unknown as { __counts: { vertices: number } }).__counts;
          const pixel = new Uint8Array(4);
          const wait = () => gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          const result = {
            script: [] as number[],
            done: [] as number[],
            calls: 0,
            vertices: 0,
          };
          for (let k = 0; k < 14; k++) {
            wait();
            counts.vertices = 0;
            const start = real();
            window.__test.advance(1, 16.4);
            result.script.push(real() - start);
            wait();
            result.done.push(real() - start);
            result.calls = Math.max(result.calls, window.__test.drawCalls());
            result.vertices = Math.max(result.vertices, counts.vertices);
          }
          return result;
        });
        const sum = all[i];
        if (!sum) continue;
        sum.script.push(...times.script);
        sum.done.push(...times.done);
        sum.calls = Math.max(sum.calls, times.calls);
        sum.vertices = Math.max(sum.vertices, times.vertices);
      }
    }
    for (const [i, { script, done, calls, vertices }] of all.entries()) {
      console.log(
        `${from}-${(from + 1) % 4} ${(builds[i]?.[0] ?? "").padEnd(10)} script ${middle(script).toFixed(1)} ms (95%: ${middle(script, 0.95).toFixed(1)})  with graphics card ${middle(done).toFixed(1)} ms (95%: ${middle(done, 0.95).toFixed(1)})  ${calls} draw calls, ${(vertices / 1e6).toFixed(2)} M corners`,
      );
    }
    // The passes of the settled picture that follow.
    for (const [i, page] of pages.entries()) {
      const pass = await page.evaluate(() => {
        const real = () => new Event("x").timeStamp;
        const gl = (document.querySelector("#gl") as HTMLCanvasElement).getContext("webgl2");
        const pixel = new Uint8Array(4);
        const wait = () => gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        const times: number[] = [];
        window.__test.advance(3, 16.4);
        for (let k = 0; k < 24; k++) {
          wait();
          const start = real();
          window.__test.advance(1, 16.4);
          wait();
          times.push(real() - start);
        }
        window.__test.advance(40, 16.4);
        return times;
      });
      console.log(
        `stop ${(from + 1) % 4} ${(builds[i]?.[0] ?? "").padEnd(8)} pass of the settled picture ${middle(pass).toFixed(1)} ms`,
      );
    }
  }
  for (const server of servers) server.close();
} finally {
  await browser.close();
  await release();
}
