import { projects } from "../../content/projects";
import { sectionIds } from "../../content/site";
import { SceneCanvas } from "../../scene/SceneCanvas";
import { useSite } from "../../shell/site";
import { readSetting } from "../../shell/storage";
import { useStage, useStageState } from "../../shell/stage/use-stage";
import { AnimationBar } from "./AnimationBar";
import { DrivePanel } from "./DrivePanel";
import styles from "./FirstScreen.module.css";
import { Icon } from "./icons";
import { Opening } from "./Opening";
import { PlayButton } from "./PlayButton";
import { AppText, BoardNews } from "./Spoken";
import { StopTexts } from "./StopTexts";

const hasFaceCard = sectionIds.includes("projeler") && projects.some(({ id }) => id === "robot");

/** The robot of the scene shows the canvas of its project card. Without the card it needs one that nobody sees. */
function UnseenFace() {
  const stage = useStage();
  return (
    <canvas
      id="face"
      className={styles.unseenFace}
      aria-hidden="true"
      ref={(canvas) => {
        if (canvas) stage.attachFace(canvas);
      }}
    />
  );
}

/** The 3D scene that fills the first window and scrolls away with the page. */
export function FirstScreen() {
  const first = sectionIds[0];
  const { text } = useSite();
  const stage = useStage();
  const scene = useStageState((state) => state.scene);
  const view = useStageState((state) => state.view);
  const asking = useStageState((state) => state.question !== null);
  const copy = text.shell.stage;

  return (
    <div
      className={`${styles.root} ${scene === "failed" ? styles.failed : ""}`}
      data-view={view ?? undefined}
      data-asking={asking || undefined}
    >
      {scene !== "failed" && (
        <>
          <Opening />
          <SceneCanvas
            start={() => stage.sceneStart()}
            savedNight={() => Boolean(readSetting("gece"))}
            hint={copy.dragHint}
            padLabel={copy.model}
            canvasClass={styles[scene]}
            view={view ?? undefined}
            onPart={() => {
              stage.partArrived();
            }}
            onReady={(api) => {
              stage.sceneReady(api);
            }}
            onFail={(error) => {
              stage.sceneFailed(error);
            }}
            onLost={() => {
              stage.sceneLost();
            }}
          >
            {view && (
              <button
                type="button"
                id="appx"
                className={styles.close}
                aria-label={copy.closeView}
                onClick={() => {
                  stage.closeView();
                }}
              >
                <Icon name="close" />
              </button>
            )}
            <AnimationBar />
            <AppText />
            <DrivePanel />
            <BoardNews />
          </SceneCanvas>
        </>
      )}
      {!hasFaceCard && <UnseenFace />}
      <StopTexts />
      {/* After the texts, so the Tab key follows what the eye sees. */}
      {scene !== "failed" && (
        <>
          <PlayButton />
          {first && (
            <a
              id="inis"
              className={styles.down}
              href={`#${first}`}
              onClick={(event) => {
                event.preventDefault();
                stage.scrollToSection(first);
              }}
            >
              <span>{copy.down}</span>
              <Icon name="scroll" />
            </a>
          )}
        </>
      )}
    </div>
  );
}
