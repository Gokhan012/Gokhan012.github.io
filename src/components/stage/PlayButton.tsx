import { useEffect, useRef } from "react";

import { useSite } from "../../shell/site";
import { useStage, useStageState } from "../../shell/stage/use-stage";
import styles from "./FirstScreen.module.css";

/** Stops and starts the change to the next stop; the ring fills while it waits. */
export function PlayButton() {
  const { text } = useSite();
  const stage = useStage();
  const ring = useRef<SVGCircleElement>(null);
  const on = useStageState((state) => state.autoplay);
  const visible = useStageState((state) => state.position.atTop && state.view === null);
  const copy = text.shell.stage;

  useEffect(() => {
    stage.attach("ring", ring.current);
    return () => {
      stage.attach("ring", null);
    };
  }, [stage]);

  return (
    <button
      type="button"
      id="play"
      className={styles.play}
      hidden={!visible}
      aria-label={on ? copy.stopAutoplay : copy.startAutoplay}
      onClick={() => {
        stage.toggleAutoplay();
      }}
    >
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" />
        <circle ref={ring} cx="22" cy="22" r="19" pathLength="100" />
        {on ? <path d="M17.5 15v14M26.5 15v14" /> : <path className={styles.triangle} d="M18 14.5l12 7.5-12 7.5z" />}
      </svg>
    </button>
  );
}
