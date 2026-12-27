import { PUBLIC_ACT_MAP } from "./acts-show";
import type { FaceAct, FaceEngine, FaceItem, FaceOptions, FaceState } from "./contract";
import {
  applyLovePose,
  applyWaitingMood,
  buildEmotion,
  createInertia,
  createShake,
  isNewYearWindow,
  makeZeroPose,
  renderWithTransition,
  stepBlink,
  stepColors,
  stepEmotion,
  stepInertia,
  stepPoseSprings,
  stepShakeFreeze,
  triggerHit,
  type ActiveEmotion,
  type BlinkState,
  type Transition,
} from "./dynamics";
import { ALL_ACTS, pickIdleAct, type IdlePickerState } from "./idle";
import { createOverlaySmoother, smoothOverlays } from "./layers";
import {
  clamp,
  computeFrameRate,
  hexToRgb,
  nextNewYear,
  timeOfDay,
  type Rgb,
  type TimeOfDay,
} from "./math";
import { burstParticles, spawnParticle, stepParticles } from "./particles";
import {
  ACT_AFTER_EMOTION,
  DARK_INK,
  LIGHT_INK,
  NORMAL,
  SLOW_ACTS,
  STATES,
  TIME_GROUND,
} from "./poses";
import { runStateScene, type StateSceneHost } from "./states";
import type {
  ActDef,
  ActHost,
  DrawItemId,
  EmotionId,
  InternalActId,
  Overlay,
  Particle,
  ParticleExtra,
  ParticleKind,
  Pose,
} from "./types";

const MAX_QUALITY = 1.5;

interface ActiveAct {
  id: InternalActId;
  def: ActDef;
  t: number;
  duration: number;
}

export function createFace(canvas: HTMLCanvasElement, options: FaceOptions = {}): FaceEngine {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context is unavailable");

  const random = options.random ?? Math.random;
  const calm = Boolean(options.reducedMotion);

  let state: FaceState = "waiting";
  let item: DrawItemId = "can";
  const p: Pose = { ...NORMAL };
  const v: Pose = makeZeroPose();
  let prevPose: Pose = { ...NORMAL };
  let overlay: Overlay = {};
  let halfWidth = 111;

  let ground: Rgb = hexToRgb(STATES.waiting.ground);
  let ink: Rgb = [...DARK_INK];
  let dayPeriod: TimeOfDay = timeOfDay(new Date().getHours());
  let clockCheckAt = -Infinity;

  let t = 0;
  let stateStart = 0;
  const blinkState: BlinkState = {
    blink: [0, 0],
    blinkT: [-9, -9],
    nextBlink: 1.6,
    longBlinkEye: null,
  };

  let wander = { x: 0, y: 0, next: 1 };
  let lookTarget: { x: number; y: number } | null = null;
  let particles: Particle[] = [];
  let love = 0;
  let strokeAccum = 0;

  const inertia = createInertia();
  let ox = 0;
  let oy = 0;

  let variant = 0;
  let power = 1;
  let lastActivity = 0;
  let nextActAt = 7;
  let pokes: number[] = [];
  const lastVariant: Partial<Record<FaceState, number>> = {};

  let mood = 0;
  const episodes: Record<"fly" | "butterfly" | "cat", number> = {
    fly: 0,
    butterfly: 0,
    cat: 0,
  };
  let episode = 0;
  let daydreamOffset = 0;

  let activeAct: ActiveAct | null = null;
  let activeEmotion: ActiveEmotion | null = null;
  let transition: Transition | null = null;
  let activeCounterEye: "counter" | undefined;
  let zNext = 0;
  const shakeState = createShake();

  const smoother = createOverlaySmoother();
  const idlePicker: IdlePickerState = { recent: [], smallCount: 0 };

  const groundHex = (s: FaceState): string =>
    s === "waiting" ? TIME_GROUND[dayPeriod] : STATES[s].ground;

  const adjustMood = (delta: number): void => {
    mood = clamp(mood + delta, -1, 1);
  };

  const spawn = (kind: ParticleKind, x: number, y: number, extra?: ParticleExtra): void =>
    spawnParticle(particles, calm, random, kind, x, y, extra);

  const burst = (kind: ParticleKind, count: number, x: number, y: number, spread: number): void =>
    burstParticles(particles, calm, random, kind, count, x, y, spread);

  const hit = (strength = 1): void => triggerHit(shakeState, calm, strength);

  const setEmotion = (
    id: EmotionId,
    strength = 0.6,
    opts?: { add?: boolean; hold?: number; decay?: number },
  ): void => {
    const { next, level } = buildEmotion(activeEmotion, id, strength, opts);
    activeEmotion = next;
    if (level === 2 && !calm) {
      if (id === "joy") burst("heart", 4, 0, -6, 130);
      if (id === "anger") v.stretch -= 1.6;
    }
  };

  const startAct = (id: InternalActId): void => {
    const def = ALL_ACTS[id];
    episode = id === "fly" || id === "butterfly" || id === "cat" ? episodes[id] : 0;
    if (activeEmotion && id !== "grumpy") activeEmotion.hold = 0;
    activeAct = { id, def, t, duration: def.duration };
    if (def.duration < 8) blinkState.nextBlink = Math.max(blinkState.nextBlink, t + Math.min(2.4, def.duration));
    love = 0;
    nextActAt = t + def.duration + (def.duration < 3.9 ? 2.5 + random() * 4 : 5 + random() * 6);
  };

  const wake = (): void => {
    lastActivity = t;
    nextActAt = t + 5 + random() * 5;
  };

  const show = (next: FaceState): void => {
    if (state === "found" && t - stateStart > 1 && next === "waiting") {
      setEmotion("joy", 0.3, { hold: 0.8, decay: 3.5 });
    } else if (next !== state && next !== "waiting") {
      activeEmotion = null;
    }

    if (!calm && groundHex(next) !== groundHex(state)) {
      transition = {
        t,
        x: 0,
        y: 20,
        prev: { ground: [...ground], ink: [...ink], state },
      };
      ground = hexToRgb(groundHex(next));
      ink = [...(next === "sleeping" ? LIGHT_INK : DARK_INK)];
    }

    power = 1 + mood * 0.6;
    let pick: number;
    do pick = Math.floor(random() * 3);
    while (pick === lastVariant[next]);
    lastVariant[next] = pick;
    variant = pick;

    state = next;
    stateStart = t;
    love = 0;
    zNext = 0;
    activeAct = null;
    wake();
    if (!calm && next !== "sleeping") blinkState.blinkT = [t, t];
    blinkState.nextBlink = Math.max(blinkState.nextBlink, t + 2.2);
  };

  const stateHost: StateSceneHost = {
    get state() {
      return state;
    },
    get variant() {
      return variant;
    },
    get power() {
      return power;
    },
    get v() {
      return v;
    },
    get zNext() {
      return zNext;
    },
    set zNext(val: number) {
      zNext = val;
    },
    spawn,
    burst,
  };

  const actHost: ActHost = {
    get t() {
      return t;
    },
    get halfWidth() {
      return halfWidth;
    },
    get ox() {
      return ox;
    },
    get oy() {
      return oy;
    },
    get episode() {
      return episode;
    },
    get v() {
      return v;
    },
    get daydreamOffset() {
      return daydreamOffset;
    },
    set daydreamOffset(val: number) {
      daydreamOffset = val;
    },
    random,
    newYear: () => nextNewYear(new Date()),
    hit,
    spawn,
    burst,
  };

  const step = (rawDt: number): void => {
    if (!(clockCheckAt > t)) {
      clockCheckAt = t + 1;
      const now = new Date();
      dayPeriod = timeOfDay(now.getHours());
      if (isNewYearWindow(now) && activeAct?.id !== "newYear") {
        show("waiting");
        startAct("newYear");
      }
    }

    const dt = stepShakeFreeze(shakeState, rawDt);

    t += dt;
    const s = t - stateStart;
    const stateCfg = STATES[state];
    let h: Pose = { ...stateCfg.pose };
    const at = (q: number) => (at: number, fn: () => void) => {
      if (q - dt < at && q >= at) fn();
    };
    const S: Overlay = {};
    strokeAccum = Math.max(0, strokeAccum - dt * 1.2);

    if (calm) {
      runStateScene(stateHost, stateCfg.sampleTime, h, S, () => undefined);
      if (state === "searching") h = { ...stateCfg.pose };
    } else {
      if (t > wander.next) {
        const g = random() < 0.4 ? 0 : 1;
        wander = { x: (random() - 0.5) * g, y: (random() - 0.5) * 0.6 * g, next: t + 0.9 + random() * 2.4 };
      }
      if (state === "waiting") {
        h.gazeX += wander.x * 1.1;
        h.gazeY += wander.y * 1.1;
        h.headX += wander.x * 1.1 * 0.35;
      }
      runStateScene(stateHost, s, h, S, at(s));
      if (state === "waiting") applyWaitingMood(h, t, mood, new Date().getHours());
      mood *= 1 - dt / 600;
      if (state === "waiting" && !activeAct && !lookTarget && love <= 0 && t > nextActAt) {
        const idle = t - lastActivity;
        if (idle > 150) show("sleeping");
        else startAct(pickIdleAct(idlePicker, idle, mood, variant, new Date(), random));
      }
    }

    if (activeEmotion) {
      activeEmotion = stepEmotion(activeEmotion, h, state, t, dt, calm);
    }

    if (activeAct) {
      const q = t - activeAct.t;
      if (q >= activeAct.duration) {
        const finished = activeAct.id;
        activeAct = null;
        const after = ACT_AFTER_EMOTION[finished];
        if (after) setEmotion(after[0], after[1], { hold: 0.4, decay: 2.4 });
        if (finished === "fly" || finished === "butterfly" || finished === "cat") episodes[finished]++;
      } else if (calm) {
        activeAct.def.run(Math.min(1.3, activeAct.def.duration / 2), h, S, () => undefined, actHost);
      } else {
        activeAct.def.run(q, h, S, at(q), actHost);
      }
    }

    if (love > 0) {
      love -= dt;
      applyLovePose(h, t, calm);
    }

    if (lookTarget && (state === "waiting" || state === "searching")) {
      h.gazeX = lookTarget.x;
      h.gazeY = lookTarget.y;
      h.headX = lookTarget.x * 0.35;
      h.crossEye = 0;
    }

    if (S.headphones) {
      h.scale *= 0.92;
      h.headY += 0.3;
    }
    if (S.eyeMode) activeCounterEye = S.eyeMode;
    h.night = state === "sleeping" ? 0.25 : 0;

    if (!calm && s < 0.1 && state !== "waiting") {
      const g = h.night;
      h = { ...prevPose, stretch: 0.86, night: g };
    } else {
      prevPose = { ...h };
    }

    stepPoseSprings(p, v, h, calm, dt);
    if (!calm) {
      smoothOverlays(smoother, S, p, halfWidth, dt);
      stepInertia(inertia, p, dt);
    }

    overlay = S;
    ox = p.headX * 14;
    oy = p.headY * 8;

    stepColors(ground, ink, S.ground || groundHex(state), state === "sleeping", calm, dt);
    stepBlink(blinkState, p, state, activeAct?.id ?? null, t, calm, random);
    particles = stepParticles(particles, dt);
  };

  const draw = (): void => {
    renderWithTransition(
      ctx,
      canvas.width,
      canvas.height,
      {
        pose: p,
        ground,
        ink,
        t,
        blink: blinkState.blink,
        particles,
        item,
        overlay,
        eyeMode: activeCounterEye,
        state,
        sway: inertia.sway,
        bounce: inertia.bounce,
        dayPeriod,
        shakeOffset: shakeState.offset,
      },
      transition,
      t,
    );
  };

  const resize = (): void => {
    const scale = Math.min(MAX_QUALITY, devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w && h) {
      canvas.width = w * scale;
      canvas.height = h * scale;
      halfWidth = 50 * (w / h);
      draw();
    }
  };

  // Match legacy startup: size the canvas and enter the waiting state.
  resize();
  show("waiting");

  return {
    resize,
    show,
    hold(nextItem: FaceItem) {
      item = nextItem;
    },
    act(name: FaceAct) {
      startAct(PUBLIC_ACT_MAP[name]);
    },
    stopAct() {
      activeAct = null;
    },
    wake,
    look(x: number, y: number) {
      lookTarget = { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
    },
    lookFree() {
      lookTarget = null;
    },
    touch(x: number, y: number) {
      wake();
      if (state === "sleeping") {
        show("waiting");
        startAct("yawn");
        return;
      }
      if (activeAct && activeAct.id !== "grumpy") activeAct = null;
      if (Math.abs(y + 0.1) < 0.5 && Math.abs(Math.abs(x) - 0.3) < 0.18) {
        const eyeIdx = x < 0 ? 0 : 1;
        blinkState.blinkT[eyeIdx] = t + 0.02;
        blinkState.longBlinkEye = eyeIdx;
        pokes = pokes.filter((q) => t - q < 5);
        pokes.push(t);
        adjustMood(-0.05);
        if (pokes.length >= Math.min(mood < -0.4 ? 2 : 9, 4) && state === "waiting") {
          pokes = [];
          startAct("grumpy");
        } else if (pokes.length > 1 && state === "waiting") {
          setEmotion("anger", 0.25, { add: true });
        }
      }
    },
    stroke(distance: number) {
      wake();
      strokeAccum += distance;
      if (strokeAccum > (activeAct?.id === "grumpy" ? 3.6 : 2.2)) {
        strokeAccum = 0;
        activeAct = null;
        adjustMood(0.14);
        if (activeEmotion?.id === "anger" || activeEmotion?.id === "sadness") {
          activeEmotion.s -= 0.45;
          activeEmotion.hold = 0;
          if (activeEmotion.s < 0.1) setEmotion("joy", 0.3);
        } else {
          setEmotion("joy", 0.36, { add: true });
        }
        burst("heart", (activeEmotion?.s ?? 0) > 0.6 ? 4 : 2, 0, -8, 120);
      }
    },
    get frameRate() {
      return computeFrameRate({
        t,
        state,
        stateStart,
        actId: activeAct?.id ?? null,
        isSlowAct: activeAct !== null && SLOW_ACTS.has(activeAct.id),
        transitionStart: transition?.t ?? null,
        shake: shakeState.shake,
        love,
        emotionStrength: activeEmotion?.s ?? 0,
        hasLookTarget: lookTarget !== null,
        blinkT: blinkState.blinkT,
        nextBlink: blinkState.nextBlink,
        hasActiveParticle: particles.some((q) => q.kind !== "z"),
        hasLayers: smoother.layers.size > 0,
      });
    },
    step,
    draw,
    dispose() {
      particles = [];
      activeAct = null;
      activeEmotion = null;
      transition = null;
    },
  };
}
