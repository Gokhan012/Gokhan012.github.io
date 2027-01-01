// node tests/shadows/start-time.ts <name>=<build folder> [...] [runs=3]
// How long the page takes until the scene is there, in Chromium and in WebKit. Most of it is the work of turning the
// shaders into a program for the graphics card; long shader texts show here. Builds take turns.
import { chromium, webkit } from "@playwright/test";

import { browserLock } from "../baseline/lock.ts";
import { serve } from "../baseline/serve.ts";

const words = process.argv.slice(2).map((word) => word.split("=") as [string, string]);
const builds = words.filter(([name]) => name !== "runs");
const runs = Number(words.find(([name]) => name === "runs")?.[1] ?? 3);

const release = await browserLock("start time");
try {
  const servers = await Promise.all(builds.map(([, folder]) => serve(folder)));
  for (const [engine, type] of Object.entries({ chromium, webkit })) {
    const times = builds.map(() => [] as string[]);
    for (let run = 0; run < runs; run++) {
      for (const [i, server] of servers.entries()) {
        // A new browser each time, so nothing is compiled already.
        const browser = await type.launch(
          engine === "chromium" ? { channel: "chromium", args: ["--disable-gpu-shader-disk-cache"] } : {},
        );
        const page = await browser.newPage({ viewport: { width: 430, height: 860 }, deviceScaleFactor: 2 });
        const start = Date.now();
        await page.goto(server.url);
        const seen = async (states: string) => {
          await page.waitForFunction(
            (names) => new RegExp(names).test(document.querySelector("#gl")?.className ?? ""),
            states,
            { timeout: 30_000 },
          );
          return ((Date.now() - start) / 1000).toFixed(1);
        };
        const there = await seen("rising|ready");
        times[i]?.push(`${there}/${await seen("ready")}`);
        await browser.close();
      }
    }
    for (const [i, [name]] of builds.entries())
      console.log(`${engine.padEnd(9)} ${name.padEnd(8)} there/ready s: ${times[i]?.join("  ") ?? ""}`);
  }
  for (const server of servers) server.close();
} finally {
  await release();
}
