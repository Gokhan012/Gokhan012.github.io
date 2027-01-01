import { useEffect, useRef } from "react";

import type { Stop } from "../../scene/contract";
import { useSite } from "../../shell/site";
import { MENU } from "../../shell/stage/page-position";
import { useStage, useStageState } from "../../shell/stage/use-stage";
import styles from "./Header.module.css";

/** Elements each stop's link points to. */
export const STOP_IDS = ["kart", "telefon", "robot", "pc"] as const;

/** Stops of the 3D scene at the top of the page, links to the sections below it. */
export function Header() {
  const { text, language, night, setLanguage, setNight, playSound } = useSite();
  const stage = useStage();
  const wire = useRef<HTMLElement>(null);
  const position = useStageState((state) => state.position);
  const stop = useStageState((state) => state.stop);
  const sound = useStageState((state) => state.sound);
  const failed = useStageState((state) => state.scene === "failed");
  const clear = useStageState((state) => state.scene !== "loading" && state.scene !== "failed");
  // The robot's head and the laptop reach under the header when they are looked at closely.
  const covered = useStageState((state) => state.view === "face" || state.view === "speaker");
  const copy = text.shell.header;

  useEffect(() => {
    stage.attach("wire", wire.current);
    return () => {
      stage.attach("wire", null);
    };
  }, [stage]);

  const look = [
    styles.header,
    position.under !== "stage" ? styles.below : "",
    position.under === "sections" ? styles.sections : "",
    clear && position.untouched && !covered ? styles.clear : "",
    failed ? styles.failed : "",
  ];
  return (
    <header className={look.join(" ")}>
      <div className={styles.left}>
        <a
          href="#kart"
          onClick={(event) => {
            event.preventDefault();
            stage.scrollToSection("kart");
          }}
        >
          {text.shell.title}
        </a>
        <div className={styles.tools}>
          <button
            type="button"
            id="lang"
            aria-label={copy.changeLanguage}
            onClick={() => {
              setLanguage(language === "en" ? "tr" : "en");
            }}
          >
            {copy.otherLanguage}
          </button>
          <button
            type="button"
            id="gece"
            aria-pressed={night}
            aria-label={copy.night}
            onClick={() => {
              playSound("lamba");
              setNight(!night);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path className={styles.moon} d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.4 6.4 0 0 0 9.7 9.7z" />
              <g className={styles.sun}>
                <circle cx="12" cy="12" r="4.4" />
                <path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8" />
              </g>
            </svg>
          </button>
          <button
            type="button"
            id="ses"
            aria-pressed={sound}
            aria-label={copy.sound}
            onClick={() => {
              stage.setSound(!sound);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z" />
              <path
                d={sound ? "M16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2" : "M16.4 9.6l4.8 4.8M21.2 9.6l-4.8 4.8"}
              />
            </svg>
          </button>
        </div>
      </div>
      <nav className={styles.menu} aria-label={copy.sectionsLabel}>
        {MENU.map((id, i) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={position.section === i ? "true" : undefined}
            onClick={(event) => {
              event.preventDefault();
              stage.scrollToSection(id);
            }}
          >
            {copy.sections[id]}
          </a>
        ))}
      </nav>
      <nav id="duraklar" className={styles.stops} aria-label={copy.stopsLabel}>
        <i ref={wire} />
        {STOP_IDS.map((id, i) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={stop === i ? "true" : undefined}
            onClick={(event) => {
              event.preventDefault();
              stage.go(i as Stop);
            }}
          >
            {copy.stops[i]}
          </a>
        ))}
      </nav>
    </header>
  );
}
