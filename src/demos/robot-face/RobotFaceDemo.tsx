import { useEffect, useRef } from "react";

import type { FetchItem } from "../../scene/contract";
import { useSite } from "../../shell/site";
import { useStage, useStageState } from "../../shell/stage/use-stage";
import demoStyles from "../demo.module.css";
import styles from "./RobotFaceDemo.module.css";

/** The robot's own face. The robot in the 3D scene shows the same canvas, so this demo is always in the page. */
export default function RobotFaceDemo() {
  const { text } = useSite();
  const stage = useStage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const ready = useStageState((state) => state.faceReady);
  const wanted = useStageState((state) => state.wanted);
  const copy = text.portfolio.demos.robotFace;
  const wishes: readonly [FetchItem, string, string][] = [
    ["can", "b-kutu", copy.cola],
    ["elma", "b-elma", copy.apple],
    ["bardak", "b-bardak", copy.cup],
  ];

  useEffect(() => {
    if (canvas.current) stage.attachFace(canvas.current);
  }, [stage]);

  return (
    <div className={`${demoStyles.card} ${styles.slot}`}>
      <h4>{copy.title}</h4>
      <p>{copy.description}</p>
      <canvas ref={canvas} id="face" className={styles.canvas} role="img" aria-label={copy.canvasLabel} />
      <div className={demoStyles.buttons}>
        {wishes.map(([item, id, name]) => (
          <button
            key={item}
            id={id}
            type="button"
            aria-pressed={wanted === item}
            disabled={!ready}
            onClick={() => {
              stage.want(item);
            }}
          >
            {name}
          </button>
        ))}
        <button
          id="b-dans"
          type="button"
          disabled={!ready}
          onClick={() => {
            stage.dance();
          }}
        >
          {copy.dance}
        </button>
      </div>
    </div>
  );
}
