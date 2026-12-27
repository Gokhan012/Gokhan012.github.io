import { useSite } from "../../shell/site";
import { useStageState } from "../../shell/stage/use-stage";
import styles from "./Opening.module.css";

const LIGHTS = [0, 1, 2, 3, 4, 5];

/** One light per arriving part, while the scene loads. */
export function Opening() {
  const { text } = useSite();
  const parts = useStageState((state) => state.parts);
  const loading = useStageState((state) => state.scene === "loading");
  return (
    <div id="acilis" className={`${styles.opening} ${loading ? "" : styles.done}`} aria-hidden="true">
      <p>{text.shell.stage.preparing}</p>
      <div>
        {LIGHTS.map((light) => (
          <i key={light} className={light < parts ? styles.on : undefined} />
        ))}
      </div>
    </div>
  );
}
