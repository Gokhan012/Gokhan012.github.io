import { useSite } from "../../shell/site";
import { useStage, useStageState } from "../../shell/stage/use-stage";
import styles from "./AnimationBar.module.css";
import { Icon } from "./icons";

/** Name of the face animation, and buttons to the one before and after. */
export function AnimationBar() {
  const { text } = useSite();
  const stage = useStage();
  const open = useStageState((state) => state.view === "face");
  const index = useStageState((state) => state.animation);
  const { animations, previousAnimation, nextAnimation } = text.shell.robot;
  return (
    <div id="anim" className={`${styles.bar} ${open ? styles.open : ""}`}>
      <button
        type="button"
        id="aprev"
        aria-label={previousAnimation}
        onClick={() => {
          stage.stepAnimation(-1);
        }}
      >
        <Icon name="left" />
      </button>
      <p aria-live="polite">
        <b>{animations[index]}</b>
        <span>{`${String(index + 1)} / ${String(animations.length)}`}</span>
      </p>
      <button
        type="button"
        id="anext"
        aria-label={nextAnimation}
        onClick={() => {
          stage.stepAnimation(1);
        }}
      >
        <Icon name="right" />
      </button>
    </div>
  );
}
