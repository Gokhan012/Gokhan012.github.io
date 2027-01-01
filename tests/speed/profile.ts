// node tests/speed/profile.ts [build=build/client] [night=1]
// Shows what the time until the 3D scene stands is spent on, on the same slow line and processor as measure.ts:
// when each file was asked for and had arrived, how long the line stood still, and which functions kept the
// processor busy. Readable names need a build without shortened names: npx react-router build --minify false
import { chromium } from "@playwright/test";

import { browserLock } from "../baseline/lock.ts";
import { serveCompressed, slowDown } from "./slow-line.ts";

interface ProfileNode {
  id: number;
  callFrame: { functionName: string; url: string; lineNumber: number };
  children?: number[];
}

const options = new Map(process.argv.slice(2).map((word) => word.split("=") as [string, string]));
const release = await browserLock("profile");
const { server, url } = await serveCompressed(options.get("build") ?? "build/client");
const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage({ viewport: { width: 430, height: 860 }, deviceScaleFactor: 2, hasTouch: true });
  const session = await page.context().newCDPSession(page);
  await slowDown(session);
  const files = new Map<string, { name: string; asked: number; first: number; done: number; size: number }>();
  let zero = 0;
  session.on("Network.requestWillBeSent", ({ requestId, request, timestamp }) => {
    zero ||= timestamp;
    files.set(requestId, { name: new URL(request.url).pathname, asked: timestamp, first: 0, done: 0, size: 0 });
  });
  session.on("Network.responseReceived", ({ requestId, timestamp }) => {
    const file = files.get(requestId);
    if (file) file.first = timestamp;
  });
  session.on("Network.loadingFinished", ({ requestId, timestamp, encodedDataLength }) => {
    const file = files.get(requestId);
    if (file) Object.assign(file, { done: timestamp, size: encodedDataLength });
  });
  if (options.has("night")) await page.addInitScript(() => localStorage.setItem("gece", "1"));
  await page.addInitScript(() => {
    const look = () => {
      const canvas = document.querySelector("#gl");
      if (canvas && /rising|ready/.test(canvas.className)) Object.assign(window, { __scene: performance.now() });
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await session.send("Profiler.enable");
  await session.send("Profiler.setSamplingInterval", { interval: 500 });
  await session.send("Profiler.start");
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => "__scene" in window, undefined, { timeout: 90_000 });
  const scene = await page.evaluate(() => (window as unknown as { __scene: number }).__scene);
  const { profile } = await session.send("Profiler.stop");

  const list = [...files.values()].filter((file) => file.done).sort((a, b) => a.asked - b.asked);
  console.log(`The scene stands after ${(scene / 1000).toFixed(2)} s\n\n asked  first   done     KB  file`);
  const at = (time: number) => (time - zero).toFixed(2).padStart(6);
  for (const { name, asked, first, done, size } of list) {
    console.log(`${at(asked)} ${at(first)} ${at(done)} ${(size / 1024).toFixed(1).padStart(6)}  ${name}`);
  }

  const nodes = new Map((profile.nodes as ProfileNode[]).map((node) => [node.id, node]));
  const parents = new Map<number, number>();
  for (const { id, children = [] } of nodes.values()) for (const child of children) parents.set(child, id);
  const own = new Map<string, number>();
  const all = new Map<string, number>();
  const busy: [from: number, to: number][] = [];
  let time = profile.startTime;
  for (const [i, sample] of (profile.samples ?? []).entries()) {
    const delta = profile.timeDeltas?.[i] ?? 0;
    time += delta;
    const name = nodes.get(sample)?.callFrame.functionName;
    if (!name || name === "(idle)" || name === "(root)") continue;
    const last = busy.at(-1);
    const start = (time - delta - profile.startTime) / 1e6;
    const end = (time - profile.startTime) / 1e6;
    if (last && start - last[1] < 0.02) last[1] = end;
    else busy.push([start, end]);
    const seen = new Set<string>();
    for (let id: number | undefined = sample; id !== undefined; id = parents.get(id)) {
      const frame = nodes.get(id)?.callFrame;
      if (!frame) break;
      const label = `${frame.functionName || "(no name)"} ${frame.url.split("/").pop() ?? ""}:${String(frame.lineNumber + 1)}`;
      if (id === sample) own.set(label, (own.get(label) ?? 0) + delta);
      if (!seen.has(label)) all.set(label, (all.get(label) ?? 0) + delta);
      seen.add(label);
    }
  }
  const print = (title: string, times: Map<string, number>, count: number) => {
    console.log(`\n${title}`);
    for (const [name, spent] of [...times].sort((a, b) => b[1] - a[1]).slice(0, count)) {
      console.log(`${(spent / 1000).toFixed(0).padStart(6)} ms  ${name}`);
    }
  };
  console.log("\nProcessor busy (longer than 50 ms, seconds after the start of the recording)");
  for (const [from, to] of busy) {
    if (to - from > 0.05) console.log(`  ${from.toFixed(2)} to ${to.toFixed(2)}  ${((to - from) * 1000).toFixed(0)} ms`);
  }
  print("Functions with everything they call", all, 45);
  print("Functions by themselves", own, 20);
} finally {
  await browser.close();
  server.close();
  await release();
}
