import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { SceneClock } from "../scene/clock";
import type { SceneApi, SceneEvents } from "../scene/contract";
import { loadFace, type RobotFace } from "../scene/face";
import { FaceReactions } from "../scene/face-reactions";
import { SceneCanvas } from "../scene/SceneCanvas";
import { exposeScene, runFrames } from "../scene/test-hooks";
import { toneOf } from "../scene/tone";
import { readSetting } from "../shell/storage";

const nothing = () => undefined;

function events(face: RobotFace): SceneEvents {
  const reactions = new FaceReactions(face);
  return {
    onProject: nothing,
    onPhoneApp: nothing,
    onBoard: nothing,
    onQuestion: nothing,
    onCloseView(view, open) {
      if (view === "face" && open) face.play(0, performance.now());
      reactions.onCloseView(view, open);
    },
    onFaceTap() {
      face.playNext(performance.now());
    },
    onDrive(event) {
      reactions.onDrive(event);
    },
  };
}

function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [face, setFace] = useState<RobotFace>();
  const [scene, setScene] = useState<SceneApi>();
  const night = readSetting("gece") !== null && readSetting("gece") !== "";
  const english = readSetting("dil") === "en";

  useEffect(() => {
    if (canvas.current) loadFace(canvas.current, false).then(setFace, console.error);
  }, []);
  useEffect(() => {
    if (!scene || !face) return;
    const clock = new SceneClock();
    exposeScene(scene, (stop) => {
      clock.go(stop);
    });
    let frames = 0;
    const welcome = () => {
      if (++frames < 4) requestAnimationFrame(welcome);
      else scene.welcome();
    };
    requestAnimationFrame(welcome);
    let shown = "";
    return runFrames((now) => {
      if (scene.state().closeView === "face" && face.showEnded(now)) face.playNext(now);
      clock.step(now, false);
      face.step(now, clock.motion, false);
      const tone = toneOf(clock.motion, night);
      if (tone.background !== shown) {
        shown = tone.background;
        const { style } = document.documentElement;
        style.setProperty("--bg", tone.background);
        style.setProperty("--ink", tone.ink);
        style.setProperty("--pad", tone.accent);
      }
      scene.render(clock.motion, now);
    });
  }, [scene, face, night]);

  return (
    <>
      {face && (
        <SceneCanvas
          savedNight={() => Boolean(readSetting("gece"))}
          start={() =>
            Promise.resolve({
              face,
              events: events(face),
              language: english ? "en" : "tr",
              night,
              reducedMotion: false,
            })
          }
          hint={english ? "Drag to turn" : "Sağa sola çevir"}
          padLabel="3B"
          onReady={(built) => {
            built.complete.then(() => {
              setScene(built);
            }, console.error);
          }}
          onFail={console.error}
        />
      )}
      {/* The same size as in the page: the robot shows this drawing. */}
      <div style={{ position: "absolute", top: "200vh", left: 0, visibility: "hidden" }}>
        <canvas ref={canvas} id="face" className="dev-face" />
        <style>{`.dev-face{display:block;width:347px;height:156px}@media(min-width:960px){.dev-face{width:600px;height:270px}}`}</style>
      </div>
    </>
  );
}

const never = () => nothing;

/** Development only: the 3D scene by itself. */
export default function DevScene() {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return inBrowser ? <Stage /> : null;
}
