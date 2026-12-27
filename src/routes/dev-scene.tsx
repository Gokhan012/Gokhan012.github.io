import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { SceneClock } from "../scene/clock";
import type { SceneApi, SceneEvents } from "../scene/contract";
import { RobotFace } from "../scene/face";
import { SceneCanvas } from "../scene/SceneCanvas";
import { exposeScene, runFrames } from "../scene/test-hooks";
import { toneOf } from "../scene/tone";
import { readSetting } from "../shell/storage";

const nothing = () => undefined;

function events(face: RobotFace): SceneEvents {
  let driving = false;
  let seen: string | undefined;
  let working = false;
  return {
    onProject: nothing,
    onPhoneApp: nothing,
    onBoard: nothing,
    onQuestion: nothing,
    onCloseView(view, open) {
      if (view === "drive") driving = open;
      if (view === "face" && open) face.play(0, performance.now());
      else if (!open && view !== "laptop" && view !== "phone") face.calm();
    },
    onFaceTap() {
      face.playNext(performance.now());
    },
    onDrive(event) {
      if (event.type === "approaching") working = true;
      if (event.type === "done" || event.type === "ready") working = false;
      if (event.type !== "sees" || event.item === seen) return;
      seen = event.item;
      if (working || !driving) return;
      if (event.item) face.found(event.item);
      else face.calm();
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
    if (canvas.current) setFace(new RobotFace(canvas.current));  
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
          start={{
            face,
            events: events(face),  
            language: english ? "en" : "tr",
            night,
            reducedMotion: false,
          }}
          hint={english ? "Drag to turn" : "Sağa sola çevir"}
          padLabel="3B"
          onReady={setScene}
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
