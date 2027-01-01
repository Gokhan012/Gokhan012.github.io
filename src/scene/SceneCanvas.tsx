import { useEffect, useRef, type ReactNode } from "react";

import { loadAssets } from "./assets";
import type { FaceScreen, SceneApi, SceneEvents } from "./contract";
import type { Language } from "../content/types";
import styles from "./SceneCanvas.module.css";

/** Asked before the engine and the models are downloaded. */
function hasWebGL() {
  const probe = document.createElement("canvas");
  const context = probe.getContext("webgl2") ?? probe.getContext("webgl");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}

interface Start {
  face: FaceScreen;
  events: SceneEvents;
  language: Language;
  night: boolean;
  reducedMotion: boolean;
}

interface Props {
  /** Asked once, when the scene is built. */
  start(): Promise<Start>;
  /** Night mode of the last visit: decides which room picture is fetched first. */
  savedNight(): boolean;
  hint: string;
  padLabel: string;
  canvasClass?: string;
  /** Another arriving part of the scene, for the opening. */
  onPart?(): void;
  onReady(scene: SceneApi): void;
  onFail(error: unknown): void;
  /** The graphics card was taken away for a moment: the scene is gone and built again at once. */
  onLost?(): void;
  /** The close view that is open; it changes how the pad looks. */
  view?: string | undefined;
  /** Buttons and texts that lie on top of the model. */
  children?: ReactNode;
}

const complete = <T extends object>(elements: T): elements is { [K in keyof T]: NonNullable<T[K]> } =>
  !Object.values(elements).includes(null);

/** Whether the browser has taken the graphics card away. Asks only for the kind of context the engine uses. */
const isLost = (canvas: HTMLCanvasElement | null) => canvas?.getContext("webgl2")?.isContextLost() ?? false;

/** Holds the elements of the 3D scene and loads its engine after the page is readable. */
export function SceneCanvas({ start, savedNight, hint, padLabel, canvasClass, onPart, onReady, onFail, onLost, view, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const first = useRef<HTMLParagraphElement>(null);
  const second = useRef<HTMLParagraphElement>(null);
  const hintBox = useRef<HTMLParagraphElement>(null);
  const callbacks = useRef({ start, savedNight, onPart, onReady, onFail, onLost });

  useEffect(() => {
    const { start, savedNight, onPart, onReady, onFail, onLost } = callbacks.current;
    const stop = new AbortController();
    let scene: SceneApi | undefined;
    /** The graphics card went away while the scene was being built on it. */
    let interrupted = false;
    const load = async () => {
      if (!hasWebGL()) throw new Error("This browser has no WebGL");
      const engine = import("./create");
      // The files of the scene do not wait for its engine.
      const assets = loadAssets(innerWidth >= 960, savedNight(), () => onPart?.());
      assets.catch(() => undefined); // reported below, after the engine has arrived
      const [{ createScene }, options] = await Promise.all([engine, start()]);
      const elements = {
        canvas: canvas.current,
        pad: pad.current,
        lines: lines.current,
        hint: hintBox.current,
      };
      if (stop.signal.aborted || !first.current || !second.current || !complete(elements)) return;
      scene = await createScene(
        { ...options, elements: { ...elements, labels: [first.current, second.current] } },
        stop.signal,
        assets,
      );
      if (!scene) return;
      const built = scene;
      built.complete.catch((error: unknown) => {
        if (scene !== built || isLost(canvas.current)) return; // a lost one is built again below
        scene = undefined;
        built.dispose();
        onFail(error);
      });
      onReady(built);
    };
    const begin = () => {
      load().catch((error: unknown) => {
        if (stop.signal.aborted) return;
        if (isLost(canvas.current)) interrupted = true;
        else onFail(error);
      });
    };
    begin();
    // Phones take the graphics card away from pages in the background. Everything on it is gone then, and most
    // pictures are kept nowhere else, so the scene starts anew. Its context stays the same and must not be lost again.
    canvas.current?.addEventListener(
      "webglcontextrestored",
      () => {
        if (!scene && !interrupted) return;
        interrupted = false;
        scene?.dispose(true);
        scene = undefined;
        onLost?.();
        begin();
      },
      { signal: stop.signal },
    );
    const leave = (pageGone: boolean) => {
      stop.abort();
      scene?.dispose(pageGone);
      scene = undefined;
    };
    // Safari's engine keeps the graphics memory of a page that was left, some 300 MB after every reload, until the tab
    // crashes. A page that is kept for the way back (`persisted`) still needs its scene.
    addEventListener(
      "pagehide",
      ({ persisted }) => {
        if (!persisted) leave(true);
      },
      { signal: stop.signal },
    );
    return () => {
      leave(false);
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} id="gl" className={`${styles.canvas} ${canvasClass ?? ""}`} aria-hidden="true" />
      <div className={styles.stage} data-view={view}>
        <div ref={pad} id="turn" className={styles.pad} tabIndex={0} role="group" aria-label={padLabel} />
        {children}
        <svg ref={lines} id="lines" className={styles.lines} aria-hidden="true" />
        <p ref={first} className={`tag ${styles.label}`}>
          <b />
          <span />
        </p>
        <p ref={second} className={`tag ${styles.label}`}>
          <b />
          <span />
        </p>
        <p ref={hintBox} id="hint" className={styles.hint}>
          {hint}
          <svg viewBox="0 0 44 14" aria-hidden="true">
            <path d="M7 2L2 7l5 5M2 7h40M37 2l5 5-5 5" />
          </svg>
        </p>
      </div>
    </>
  );
}
