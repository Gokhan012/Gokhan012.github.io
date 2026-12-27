/** Test controls that `freeze` adds to the page. */
export interface Frozen {
  /** Moves the page clock forward in equal steps and draws one frame per step. */
  advance(frames: number, step: number): void;
  /** Waits for real browser frames, so observers and compositing catch up. The page clock stands still. */
  settle(): Promise<void>;
  /** WebGL draw calls of the last frame. */
  drawCalls(): number;
}

/**
 * Runs in the page before any of its scripts. Every clock stands still until `advance` is called,
 * the date never changes and Math.random gives the same numbers in every run.
 */
export function freeze(date: number): void {
  const page = window as unknown as Window & {
    __still: number;
    __frame?: (now: number) => void;
    __test: Frozen;
  };
  page.__still = 1;

  let now = 0;
  let ids = 0;
  const realFrame = window.requestAnimationFrame.bind(window);
  const frames = new Map<number, FrameRequestCallback>();
  const timers = new Map<number, { at: number; every: number; run: () => void }>();

  const RealDate = Date;
  window.Date = new Proxy(RealDate, {
    construct: (target, args) => (args.length ? Reflect.construct(target, args) : new target(date)) as object,
    apply: () => new RealDate(date).toString(),
    get: (target, key) => (key === "now" ? () => date : (Reflect.get(target, key) as unknown)),
  });
  performance.now = () => now;

  const stream = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = stream(1);

  // The robot face blinks at random moments. Three.js draws from Math.random too, for object ids, so without
  // its own stream the face would depend on how many objects a scene creates.
  const faceRandom = stream(2);
  // The app's face engine takes its numbers from here; for legacy the engine is wrapped below.
  Object.assign(window, { __faceRandom: faceRandom });
  const withFaceRandom = <T>(run: () => T): T => {
    const before = Math.random;
    Math.random = faceRandom;
    try {
      return run();
    } finally {
      Math.random = before;
    }
  };
  type FaceClass = new (...args: unknown[]) => object;
  let face: FaceClass | undefined;
  Object.defineProperty(window, "RobotYuzu", {
    get: () => face,
    set(engine: FaceClass) {
      const methods = engine.prototype as Record<string, unknown>;
      for (const name of Object.getOwnPropertyNames(methods)) {
        const method = Object.getOwnPropertyDescriptor(methods, name)?.value as unknown;
        if (name === "constructor" || typeof method !== "function") continue;
        methods[name] = function (this: unknown, ...args: unknown[]) {
          return withFaceRandom(() => method.apply(this, args) as unknown);
        };
      }
      face = new Proxy(engine, {
        construct: (target, args, self) => withFaceRandom(() => Reflect.construct(target, args, self) as object),
      });
    },
  });

  window.requestAnimationFrame = (run) => {
    frames.set(++ids, run);
    return ids;
  };
  window.cancelAnimationFrame = (id) => void frames.delete(id);

  const start = (repeat: boolean) => (run: TimerHandler, delay = 0, ...args: unknown[]) => {
    if (typeof run !== "function") throw new Error("String timers are not supported");
    const wait = Math.max(1, delay);
    timers.set(++ids, { at: now + wait, every: repeat ? wait : 0, run: () => void run(...args) });
    return ids;
  };
  const stop = (id?: number) => void (id !== undefined && timers.delete(id));
  window.setTimeout = start(false) as typeof window.setTimeout;
  window.setInterval = start(true) as typeof window.setInterval;
  window.clearTimeout = stop as typeof window.clearTimeout;
  window.clearInterval = stop as typeof window.clearInterval;

  let calls = 0;
  for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"] as const) {
    const draw = WebGL2RenderingContext.prototype[name] as (...args: unknown[]) => void;
    Object.defineProperty(WebGL2RenderingContext.prototype, name, {
      value(this: WebGL2RenderingContext, ...args: unknown[]) {
        calls++;
        draw.apply(this, args);
      },
    });
  }
  // Sound runs on its own real clock; without it the speaker view uses the page clock.
  for (const name of ["AudioContext", "webkitAudioContext"]) Reflect.deleteProperty(window, name);

  page.__test = {
    drawCalls: () => calls,
    advance(count, step) {
      for (let i = 0; i < count; i++) {
        now += step;
        const due = [...timers].filter(([, timer]) => timer.at <= now).sort((a, b) => a[1].at - b[1].at);
        for (const [id, timer] of due) {
          if (!timers.has(id)) continue;
          if (timer.every) timer.at += timer.every;
          else timers.delete(id);
          timer.run();
        }
        const waiting = [...frames.values()];
        frames.clear();
        for (const run of waiting) run(now);
        calls = 0;
        // The portfolio alone has no frame loop.
        page.__frame?.(now);
      }
    },
    settle: () => new Promise((done) => realFrame(() => realFrame(() => realFrame(() => done())))),
  };
}
