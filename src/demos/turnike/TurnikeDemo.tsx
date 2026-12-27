import { useEffect, useRef, useState, type CSSProperties } from "react";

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

export default function TurnikeDemo() {
  const { language, text, playSound } = useSite();
  const copy = text.portfolio.demos.turnike;

  const [photoMode, setPhotoMode] = useState(false);
  const [statusKey, setStatusKey] = useState<StatusKey>(() =>
    language === "en" ? "waiting" : "idle",
  );
  const [pathData, setPathData] = useState(() => buildCurvePath(createBaselineSamples()));
  const [eyeScale, setEyeScale] = useState(1);

  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (language === "en" && statusKey === "idle") {
      setStatusKey("waiting"); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [language, statusKey]);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const start = (mode: TurnikeMode) => {
    cancelAnimationFrame(rafRef.current);
    setPhotoMode(mode === "foto");

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setEyeScale(1);
      setPathData(buildCurvePath(buildFinalSamples(mode)));
      setStatusKey(mode === "canli" ? "liveOk" : "photoNo");
      playSound(mode === "canli" ? "bip" : "kapak");
      return;
    }

    const samples = createBaselineSamples();
    const startTime = performance.now();
    let lastSample = 0;
    let decided = false;

    setStatusKey("watching");
    setEyeScale(1);
    setPathData(buildCurvePath(samples));

    const step = (now: number) => {
      const elapsed = now - startTime;
      if (now - lastSample >= 33) {
        lastSample = now;
        const { openness, eyeScale: nextScale } = sampleEyeOpenness(mode, elapsed);
        samples.push(openness);
        samples.shift();
        setPathData(buildCurvePath(samples));
        if (mode === "canli") setEyeScale(nextScale);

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
        setEyeScale(1);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const stateAttr = statusKey === "liveOk" ? "ok" : statusKey === "photoNo" ? "no" : "";
  const stateClass = statusKey === "liveOk" ? styles.ok : statusKey === "photoNo" ? styles.no : "";

  return (
    <div
      id="turnike"
      className={`${demoStyles.card} ${photoMode ? styles.photo : ""} ${stateClass}`}
      data-s={stateAttr}
      style={{ "--goz": eyeScale } as CSSProperties}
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
            <path d={pathData} />
          </svg>
          <p id="tdur" className={styles.status} aria-live="polite">
            {statusKey === "idle" ? "" : copy[statusKey]}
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
