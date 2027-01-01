import { SoundEffects } from "../../audio/effects";
import type { Language } from "../../content/types";
import { SceneClock } from "../../scene/clock";
import type { CloseView, DriveEvent, DriveKey, FetchItem, SceneApi, SceneEvents, Stop } from "../../scene/contract";
import { loadFace, type RobotFace } from "../../scene/face";
import { FaceReactions } from "../../scene/face-reactions";
import { smooth } from "../../scene/math";
import { exposeScene, runFrames } from "../../scene/test-hooks";
import { toneOf } from "../../scene/tone";
import { messages } from "../../content/site";
import type { SoundName } from "../site";
import { readSetting, saveSetting } from "../storage";
import { Autoplay } from "./autoplay";
import { FaceTouch } from "./face-touch";
import { readPosition } from "./page-position";
import { initialState, type BoardNews, type DriveText, type StageState } from "./state";
import { motorSpeed, TransitionSounds } from "./transition-sounds";

const RISE_MS = 2400;
const NEWS_MS = 2600;
const BLOCKED_MS = 1500;
const ARROWS: Partial<Record<string, DriveKey>> = {
  ArrowUp: "forward",
  ArrowDown: "back",
  ArrowLeft: "left",
  ArrowRight: "right",
};
const APPROACH: Record<FetchItem, DriveText> = { can: "toCan", elma: "toElma", bardak: "toBardak" };

/** Elements the frame loop writes to without React. */
interface LiveElements {
  /** The line between the stops in the header. */
  wire: HTMLElement;
  /** The ring around the pause button. */
  ring: SVGCircleElement;
  /** What the robot's camera sees. */
  camera: HTMLElement;
}

/** Something the visitor asked for that has to wait until the scene stands at `stop`. */
interface Wish {
  stop: Stop;
  run: (scene: SceneApi) => void;
  /** The transition has to be over, not only on its way. */
  arrived?: boolean;
  /** The page has to be scrolled to its top. */
  atTop?: boolean;
  /** When the page was first found not to be there. */
  since?: number;
}

/** Runs the first screen: clock, autoplay, sounds and the robot's face. React only reads its state. */
export class StageController {
  state: StageState = initialState;
  private readonly listeners = new Set<() => void>();
  private readonly live: Partial<LiveElements> = {};
  private readonly clock = new SceneClock();
  private readonly autoplay = new Autoplay();
  private readonly effects = new SoundEffects();
  private readonly transitionSounds = new TransitionSounds((name) => {
    this.effects.play(name);
  });
  private readonly faceTouch = new FaceTouch();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private face: RobotFace | undefined;
  private faceLoading: Promise<RobotFace> | undefined;
  private canvasFound: (canvas: HTMLCanvasElement) => void = () => undefined;
  /** The scene comes before the face's canvas in the page, so it has to wait for it. */
  private readonly faceCanvas = new Promise<HTMLCanvasElement>((resolve) => {
    this.canvasFound = resolve;
  });
  private reactions: FaceReactions | undefined;
  private scene: SceneApi | undefined;
  private language: Language = "tr";
  private night = false;
  private calm = false;
  /** Asked for before the scene was on its way to the stop it belongs to. */
  private wish: Wish | undefined;
  private quickView = false;
  private opening = true;
  /** Every machine of the scene is there. */
  private complete = false;
  private lockedFromPage = false;
  private seen: { item?: FetchItem; distanceCm?: number } = {};
  private shownTone = "";
  private shownRing = "";
  private shownWire = "";

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private set(change: Partial<StageState>) {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) listener();
  }

  /** Runs once after `ms`; starting the same timer again replaces it. */
  private later(name: string, ms: number, run: () => void) {
    clearTimeout(this.timers.get(name));
    this.timers.set(name, setTimeout(run, ms));
  }

  // ---- Start and end

  /** Connects the page. Returns the function that disconnects it. */
  start(): () => void {
    const stop = new AbortController();
    const { signal } = stop;
    const passive = { signal, passive: true };
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sound = Boolean(readSetting("ses"));
    this.effects.on = sound;
    this.set({ autoplay: !this.calm, sound });
    this.measure();

    for (const name of ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"]) {
      addEventListener(
        name,
        () => {
          this.autoplay.touched(performance.now());
        },
        passive,
      );
    }
    for (const name of ["pointerup", "keydown", "touchend"]) {
      addEventListener(
        name,
        () => {
          this.effects.resume();
        },
        passive,
      );
    }
    addEventListener(
      "scroll",
      () => {
        this.measure();
      },
      passive,
    );
    addEventListener(
      "blur",
      () => {
        this.releaseKeys();
      },
      passive,
    );
    addEventListener(
      "resize",
      () => {
        this.measure();
        this.scene?.wake();
      },
      passive,
    );
    for (const name of ["keydown", "keyup"] as const) {
      addEventListener(
        name,
        (event) => {
          this.onKey(event);
        },
        { signal },
      );
    }
    // The page grows while its lower parts load. Measured in the next frame: what it changes may resize the page
    // again, and doing that inside the callback is an error in Safari's engine.
    let measuring = 0;
    const sizes = new ResizeObserver(() => {
      cancelAnimationFrame(measuring);
      measuring = requestAnimationFrame(() => {
        this.measure();
      });
    });
    sizes.observe(document.body);
    this.faceTouch.start(signal);
    const stopFrames = runFrames((now) => {
      this.frame(now);
    });
    return () => {
      stop.abort();
      sizes.disconnect();
      cancelAnimationFrame(measuring);
      stopFrames();
      for (const timer of this.timers.values()) clearTimeout(timer);
      this.reactions?.dispose();
      this.face?.engine.dispose();
      this.effects.dispose();
    };
  }

  /** Elements that change every frame. */
  attach<K extends keyof LiveElements>(name: K, element: LiveElements[K] | null) {
    this.live[name] = element ?? undefined;
    this.shownRing = this.shownWire = "";
  }

  /** The canvas of the face lives in the robot's project card; the robot in the scene shows the same picture. */
  attachFace(canvas: HTMLCanvasElement) {
    if (this.faceLoading) return;
    this.faceLoading = loadFace(canvas, matchMedia("(prefers-reduced-motion: reduce)").matches);
    this.canvasFound(canvas);
    this.faceLoading.then(
      (face) => {
        this.face = face;
        this.reactions = new FaceReactions(face);
        this.faceTouch.connect(canvas, face.engine);
        this.set({ faceReady: true });
      },
      (error: unknown) => {
        this.sceneFailed(error);
      },
    );
  }

  /** What the scene needs, as soon as the face is there. */
  async sceneStart() {
    await this.faceCanvas;
    const face = await this.faceLoading;
    if (!face) throw new Error("The robot has no face");
    const { language, night, calm } = this;
    return { face, events: this.events, language, night, reducedMotion: calm };
  }

  partArrived() {
    this.set({ parts: this.state.parts + 1 });
  }

  /** The browser took the graphics card away and gave it back; the scene is built again. */
  sceneLost() {
    this.scene = undefined;
    this.complete = false;
    this.opening = true;
    this.releaseKeys();
    const { view, app, question, drive, parts, project } = initialState;
    this.set({ scene: "loading", view, app, question, drive, parts, project });
  }

  sceneReady(scene: SceneApi) {
    this.scene = scene;
    scene.setLanguage(this.language);
    scene.setNight(this.night);
    this.partArrived();
    let risen = false;
    let complete = false;
    const ready = () => {
      if (!risen || !complete || this.scene !== scene) return;
      this.opening = false;
      this.set({ scene: "ready" });
      this.autoplay.restart(performance.now());
    };
    scene.complete.then(
      () => {
        if (this.scene !== scene) return;
        this.complete = complete = true;
        exposeScene(scene);
        if (this.state.goal !== this.clock.motion.to) this.clock.go(this.state.goal);
        ready();
      },
      () => undefined, // reported by the canvas
    );
    if (this.calm || this.clock.motion.to !== 0) {
      risen = true;
      return;
    }
    this.set({ scene: "dark" });
    let frames = 0;
    // The first frames compile the materials and would stutter.
    const rise = () => {
      if (this.scene !== scene) return;
      if (++frames < 4) {
        requestAnimationFrame(rise);
        return;
      }
      scene.welcome();
      this.set({ scene: "rising" });
      this.later("opening", RISE_MS, () => {
        risen = true;
        ready();
      });
    };
    requestAnimationFrame(rise);
  }

  sceneFailed(error: unknown) {
    console.error(error);
    this.opening = false;
    this.scene = undefined;
    this.set({ scene: "failed" });
  }

  // ---- What the visitor does

  setLanguage(language: Language) {
    if (language === this.language) return;
    this.language = language;
    this.scene?.setLanguage(language);
    this.showSeen();
  }

  setNight(night: boolean) {
    if (night === this.night) return;
    this.night = night;
    this.scene?.setNight(night);
  }

  setSound(on: boolean) {
    this.effects.on = on;
    saveSetting("ses", on ? "1" : "");
    this.set({ sound: on });
    this.later("sound", 60, () => {
      this.play("tik");
    });
  }

  /** The quick view covers the page: the scene stands still. */
  setQuickView(open: boolean) {
    if (this.quickView === open) return;
    this.quickView = open;
    this.autoplay.restart(performance.now());
  }

  play(name: SoundName) {
    this.effects.play(name);
  }

  go(stop: Stop) {
    this.autoplay.restart(performance.now());
    this.choose(stop);
    if (scrollY > innerHeight * 0.3) scrollTo({ top: 0, behavior: this.calm ? "auto" : "smooth" });
  }

  private choose(stop: Stop) {
    this.wish = undefined;
    // The robot and the laptop arrive a little later than the board; until then the choice waits.
    if (!this.scene || this.complete || stop < 2) this.clock.go(stop);
    this.set({ goal: stop });
  }

  toggleAutoplay() {
    this.autoplay.restart(performance.now());
    this.set({ autoplay: !this.state.autoplay });
  }

  scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: this.calm ? "auto" : "smooth" });
  }

  openView(view: Exclude<CloseView, "phone">) {
    if (view === "drive" && (!this.state.drive.busy || this.state.drive.says === "returning")) this.say("start");
    this.wishFor({
      stop: view === "laptop" || view === "speaker" ? 3 : 2,
      run: (scene) => {
        scene.openCloseView(view);
      },
    });
  }

  closeView() {
    this.wish = undefined;
    this.scene?.closeCloseView();
  }

  openApp(app: NonNullable<StageState["app"]>["id"]) {
    this.wishFor({
      stop: 1,
      run: (scene) => {
        scene.openApp(app);
      },
    });
  }

  /**
   * The text of a stop is there at once, but after two quick choices the scene first hurries to the stop between. What
   * is asked for meanwhile waits; the scene would drop it, or open it and close it again. The same while the scene or
   * the machine of that stop is still on its way.
   */
  private wishFor(wish: Wish) {
    if (this.state.goal !== wish.stop) return;
    this.wish = wish;
    // After a way up the scene has to be drawn at its stop first.
    if (!wish.atTop) this.grantWish();
  }

  private grantWish(now = performance.now()) {
    const { scene, wish, clock } = this;
    const { stageGone } = this.state.position;
    if (wish && !wish.atTop && stageGone) {
      // Asked for on the first screen and then left it: nothing may open out of sight.
      this.wish = undefined;
      return;
    }
    if (!scene || !wish || clock.motion.to !== wish.stop) return;
    if (wish.arrived && !clock.resting) return;
    if (wish.atTop && scrollY > 8) {
      // The page is still on its way up. A visitor who scrolls away again wants something else.
      wish.since ??= now;
      if (now - wish.since > 4000) this.wish = undefined;
      return;
    }
    if (stageGone || this.quickView) return;
    this.wish = undefined;
    wish.run(scene);
  }

  stepProject(direction: 1 | -1) {
    this.scene?.stepProject(direction);
  }

  ask(question: number) {
    this.wishFor({
      stop: 3,
      arrived: true,
      run: (scene) => {
        scene.ask(question);
      },
    });
  }

  stepAnimation(direction: 1 | -1) {
    if (this.face) this.set({ animation: this.face.playNext(performance.now(), direction) });
  }

  fetch(item?: FetchItem) {
    this.scene?.fetch(item);
  }

  press(key: DriveKey, pressed: boolean) {
    this.scene?.drive(key, pressed);
    if (this.state.keys[key] !== pressed) this.set({ keys: { ...this.state.keys, [key]: pressed } });
  }

  /** Without the panel no key is held any more, even if its release was never heard. */
  private releaseKeys() {
    for (const key of Object.values(ARROWS)) if (key && this.state.keys[key]) this.press(key, false);
  }

  /** The box demo and the board share one lock. The board starts locked and the demo open, so it is told which. */
  toggleBox() {
    const locked = !this.state.boxLocked;
    if (this.scene) {
      this.lockedFromPage = true;
      this.scene.board("kilit", locked);
      this.lockedFromPage = false;
    } else this.set({ boxLocked: locked });
  }

  /** Face demo: the visitor asks for an item, or takes the wish back. */
  want(item: FetchItem) {
    const wanted = this.state.wanted === item ? null : item;
    this.set({ wanted });
    if (wanted) this.face?.found(wanted, false);
    else this.face?.engine.show("waiting");
  }

  dance() {
    this.set({ wanted: null });
    this.face?.dance();
  }

  tryOnLaptop() {
    this.goAndThen(3, (scene) => {
      scene.ask(0);
    });
  }

  playSpeaker() {
    this.goAndThen(3, (scene) => {
      scene.openCloseView("speaker");
    });
  }

  /** Goes to a stop and acts as soon as the scene stands there. */
  private goAndThen(stop: Stop, run: (scene: SceneApi) => void) {
    this.go(stop);
    this.wishFor({ stop, arrived: true, atTop: true, run });
  }

  private onKey(event: KeyboardEvent) {
    const pressed = event.type === "keydown";
    if (pressed && event.key === "Escape") this.closeView();
    const key = ARROWS[event.key];
    if (!key || this.state.view !== "drive") return;
    event.preventDefault();
    this.press(key, pressed);
  }

  private measure() {
    const next = readPosition();
    const { position, view } = this.state;
    if ((Object.keys(next) as (keyof typeof next)[]).some((key) => next[key] !== position[key])) {
      this.set({ position: next });
    }
    if (!next.atTop && view) this.closeView();
  }

  // ---- What the scene tells

  private readonly events: SceneEvents = {
    onProject: (project) => {
      this.play("tik");
      this.set({ project });
    },
    onPhoneApp: (id, page) => {
      this.set({ app: id && page !== "home" ? { id, page } : null });
    },
    onCloseView: (view, open) => {
      if (view === "laptop") this.play("tik");
      if (view === "face" && open && this.face) {
        this.set({ wanted: null, animation: this.face.play(0, performance.now()) });
      }
      if (view === "drive") this.releaseKeys();
      this.reactions?.onCloseView(view, open);
      if (open) this.set({ view });
      else if (this.state.view === view) this.set({ view: null });
    },
    onFaceTap: () => {
      this.stepAnimation(1);
    },
    onBoard: (action, locked) => {
      // The button of the box demo makes its own sound.
      if (!this.lockedFromPage) this.play(action === "kilit" ? "kilit" : "bip");
      if (action === "kilit") this.set({ boxLocked: locked });
      this.tellNews(
        action === "kilit" ? (locked ? "locked" : "unlocked") : action === "sifirla" ? "restarted" : "running",
      );
    },
    onQuestion: (index, answered) => {
      if (answered) this.play("tik");
      this.set({ question: index < 0 ? null : { index, answered } });
    },
    onDrive: (event) => {
      this.reactions?.onDrive(event);
      this.onDrive(event);
    },
  };

  private tellNews(text: BoardNews) {
    this.set({ news: { text, shown: true } });
    this.later("news", NEWS_MS, () => {
      this.set({ news: { text, shown: false } });
    });
  }

  private say(says: DriveText, busy = false) {
    const items = this.scene?.items() ?? this.state.drive.items;
    this.set({ drive: { says, busy, items } });
  }

  private onDrive(event: DriveEvent) {
    switch (event.type) {
      case "sees":
        this.seen = event;
        this.showSeen();
        return;
      case "approaching":
        if (event.item) this.say(APPROACH[event.item], true);
        return;
      case "grabbed":
        this.play("kon");
        this.say("grabbed", true);
        return;
      case "done":
        this.play("bip");
        this.say(Object.values(this.scene?.items() ?? {}).includes("floor") ? "next" : "all");
        return;
      case "blocked":
        this.play("kapak");
        this.say("blocked");
        this.later("blocked", BLOCKED_MS, () => {
          if (!this.state.drive.busy) this.say("start");
        });
        return;
      case "returning":
        this.say("returning", true);
        return;
      case "ready":
        this.say("start");
    }
  }

  /** Changes while the robot drives, so it is written without React. */
  private showSeen() {
    const { camera } = this.live;
    if (!camera) return;
    const { cameraLooks, cameraSees, items, distanceUnit } = messages[this.language].shell.robot;
    const { item, distanceCm } = this.seen;
    camera.textContent = item ? `${cameraSees} ${items[item]}, ${String(distanceCm)} ${distanceUnit}` : cameraLooks;
  }

  // ---- Every frame

  private frame(now: number) {
    const { clock, face, scene, state } = this;
    const { motion } = clock;
    this.waitForNext(now);
    if (state.view === "face" && face?.showEnded(now)) this.stepAnimation(1);
    clock.step(now, this.calm);
    if (motion.to !== this.state.stop) this.set({ stop: motion.to });
    if (state.sound) this.makeSounds();
    face?.step(now, motion, this.faceTouch.visible, !state.position.stageGone);
    this.paint();
    if (scene && !this.quickView && !state.position.stageGone) scene.render(motion, now);
    this.grantWish(now);
  }

  private waitForNext(now: number) {
    const { autoplay, clock, scene, state } = this;
    const idle =
      scene !== undefined &&
      !this.quickView &&
      !this.opening &&
      state.position.atTop &&
      state.autoplay &&
      !document.hidden &&
      clock.resting;
    const due = autoplay.step(now, idle);
    const ring = (100 - autoplay.share * 100).toFixed(1);
    if (ring !== this.shownRing && this.live.ring) {
      this.shownRing = ring;
      this.live.ring.style.strokeDashoffset = ring;
    }
    if (!due || scene?.state().busy) return;
    autoplay.restart(0);
    this.choose(((clock.motion.to + 1) % 4) as Stop);
  }

  private makeSounds() {
    const { motion } = this.clock;
    this.transitionSounds.step(motion);
    const driving = this.state.view === "drive" && !this.quickView ? (this.scene?.driveSpeed() ?? 0) : 0;
    this.effects.drive(motorSpeed(motion) || driving);
  }

  private paint() {
    const { motion } = this.clock;
    const { background, ink, accent } = toneOf(motion, this.night);
    if (background !== this.shownTone) {
      this.shownTone = background;
      const { style } = document.documentElement;
      style.setProperty("--bg", background);
      style.setProperty("--ink", ink);
      style.setProperty("--pad", accent);
    }
    const { from, to, progress } = motion;
    const wire = `scaleX(${String((from + (to - from) * smooth(progress)) / 3)})`;
    if (wire !== this.shownWire && this.live.wire) {
      this.shownWire = wire;
      this.live.wire.style.transform = wire;
    }
  }
}
