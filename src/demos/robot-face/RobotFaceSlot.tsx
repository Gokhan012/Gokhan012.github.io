import { useSite } from "../../shell/site";
import demoStyles from "../demo.module.css";
import styles from "./RobotFaceSlot.module.css";

// Task 1.4 fills this slot with the interactive robot face canvas and controls.
export default function RobotFaceSlot() {
  const { text } = useSite();
  const copy = text.portfolio.demos.robotFace;

  return (
    <div className={`${demoStyles.card} ${styles.slot}`}>
      <h4>{copy.title}</h4>
      <p>{copy.description}</p>
      <canvas id="face" className={styles.canvas} role="img" aria-label={copy.canvasLabel} />
      <div className={demoStyles.buttons}>
        <button id="b-kutu" type="button" aria-pressed={false} disabled>
          {copy.cola}
        </button>
        <button id="b-elma" type="button" aria-pressed={false} disabled>
          {copy.apple}
        </button>
        <button id="b-bardak" type="button" aria-pressed={false} disabled>
          {copy.cup}
        </button>
        <button id="b-dans" type="button" disabled>
          {copy.dance}
        </button>
      </div>
    </div>
  );
}
