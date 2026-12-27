import { useEffect, useRef, useState } from "react";

import { useSite } from "../../shell/site";
import demoStyles from "../demo.module.css";
import {
  buildCurvePath,
  buildFinalSamples,
  createBaselineSamples,
  sampleEyeOpenness,
  type TurnikeMode,
} from "./blink";
import styles from "./TurnikeDemo.module.css";

type StatusKey = "idle" | "waiting" | "watching" | "liveOk" | "photoNo";

const INITIAL_PATH = buildCurvePath(createBaselineSamples());

export default function TurnikeDemo() {
  const { language, text, playSound } = useSite();
  const copy = text.portfolio.demos.turnike;

  const [photoMode, setPhotoMode] = useState(false);
  const [statusKey, setStatusKey] = useState<StatusKey>("idle");
  const [seenOtherLanguage, setSeenOtherLanguage] = useState(false);

  // Match legacy: initial Turkish load leaves #tdur empty, while English (or switching back) shows waiting.
  if (language !== "tr" && !seenOtherLanguage) {
    setSeenOtherLanguage(true);
  }

  const rootRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const setVisuals = (path: string, eyeScale: number) => {
    pathRef.current?.setAttribute("d", path);
    rootRef.current?.style.setProperty("--goz", String(eyeScale));
  };

  const start = (mode: TurnikeMode) => {
    cancelAnimationFrame(rafRef.current);
    setPhotoMode(mode === "foto");

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setVisuals(buildCurvePath(buildFinalSamples(mode)), 1);
      setStatusKey(mode === "canli" ? "liveOk" : "photoNo");
      playSound(mode === "canli" ? "bip" : "kapak");
      return;
    }

    const samples = createBaselineSamples();
    const startTime = performance.now();
    let lastSample = 0;
    let decided = false;

    setStatusKey("watching");
    setVisuals(buildCurvePath(samples), 1);

    const step = (now: number) => {
      const elapsed = now - startTime;
      if (now - lastSample >= 33) {
        lastSample = now;
        const { openness, eyeScale } = sampleEyeOpenness(mode, elapsed);
        samples.push(openness);
        samples.shift();
        setVisuals(buildCurvePath(samples), mode === "canli" ? eyeScale : 1);

        if (!decided && mode === "canli" && elapsed > 1000) {
          decided = true;
          setStatusKey("liveOk");
          playSound("bip");
        } else if (!decided && mode === "foto" && elapsed > 2000) {
          decided = true;
          setStatusKey("photoNo");
          playSound("kapak");
        }
      }

      if (elapsed < (mode === "canli" ? 1700 : 2200)) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rootRef.current?.style.setProperty("--goz", "1");
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const displayStatus: StatusKey =
    statusKey === "idle" && (language === "en" || seenOtherLanguage) ? "waiting" : statusKey;
  const stateAttr = displayStatus === "liveOk" ? "ok" : displayStatus === "photoNo" ? "no" : "";
  const stateClass =
    displayStatus === "liveOk" ? styles.ok : displayStatus === "photoNo" ? styles.no : "";

  return (
    <div
      id="turnike"
      ref={rootRef}
      className={`${demoStyles.card} ${photoMode ? styles.photo : ""} ${stateClass}`}
      data-s={stateAttr}
    >
      <div className={styles.row}>
        <svg className={styles.face} viewBox="0 0 120 132" aria-hidden="true">
          <rect className={styles.paper} x="6" y="3" width="108" height="126" rx="5" />
          <path
            className={styles.shoulder}
            d="M14 129c4-24 24-30 46-30s42 6 46 30z"
          />
          <ellipse cx="60" cy="60" rx="32" ry="40" fill="#e3b48d" />
          <path
            d="M27 56c-3-30 14-42 33-42s37 12 33 42c-6-17-15-23-33-23s-28 7-33 23z"
            fill="#3a2a22"
          />
          <g className={styles.eyes}>
            <ellipse cx="47" cy="61" rx="5" ry="5.5" />
            <ellipse cx="73" cy="61" rx="5" ry="5.5" />
          </g>
          <path
            d="M50 82c6 5 14 5 20 0"
            fill="none"
            stroke="#7d4a35"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
        <div className={styles.meter}>
          <span>{copy.eyeOpenness}</span>
          <svg
            id="ear"
            className={styles.graph}
            viewBox="0 0 300 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="0" x2="300" y1="46" y2="46" />
            <path ref={pathRef} d={INITIAL_PATH} />
          </svg>
          <p id="tdur" className={styles.status} aria-live="polite">
            {displayStatus === "idle" ? "" : copy[displayStatus]}
          </p>
        </div>
      </div>
      <div className={demoStyles.buttons}>
        <button
          type="button"
          id="tcanli"
          className={demoStyles.primary}
          onClick={() => start("canli")}
        >
          {copy.blinkButton}
        </button>
        <button type="button" id="tfoto" onClick={() => start("foto")}>
          {copy.photoButton}
        </button>
      </div>
    </div>
  );
}
