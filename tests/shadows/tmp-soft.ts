import { chromium } from "@playwright/test";
import { serve } from "../baseline/serve.ts";
import { browserLock } from "../baseline/lock.ts";
import { freeze } from "../baseline/freeze.ts";
const release = await browserLock("cost");
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const folder of process.argv.slice(2)) {
    const server = await serve(folder);
      const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 });
      await page.addInitScript(freeze, Date.parse("2026-01-15T10:24:00+03:00"));
      const t0 = Date.now();
      await page.goto(`${server.url}dev/scene`, { waitUntil: "networkidle" });
      while (!(await page.evaluate(() => "__gl" in window))) await page.waitForTimeout(50);
      const t1 = Date.now() - t0;
      const r = await page.evaluate(() => {
        const real = () => new Event("x").timeStamp;
        const gl = (document.querySelector("#gl") as HTMLCanvasElement).getContext("webgl2")!;
        const px = new Uint8Array(4);
        const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const one = () => { wait(); const s = real(); window.__test.advance(1, 16.4); wait(); return Math.round(real() - s); };
        const first = [one(), one(), one(), one()];
        const rest = Array.from({ length: 8 }, one);
        window.__test.advance(40, 16.4); wait();
        (window as any).__go(2);
        const go = Array.from({ length: 10 }, one);
        return { first, rest, go };
      });
      console.log(folder.slice(-10), "arrives", t1, JSON.stringify(r));
      await page.close();
    server.close();
  }
} finally { await browser.close(); await release(); }
