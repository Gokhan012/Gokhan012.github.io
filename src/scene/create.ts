import { loadModels, type SceneAssets } from "./assets";
import type { Localized } from "../content/types";
import type { SceneApi, SceneOptions } from "./contract";
import { buildLaptop } from "./models/laptop";
import { buildRobot } from "./models/robot";
import { drawQuestion, questionDuration } from "./laptop/question";
import { PhoneScreen } from "./phone/screen";
import { Stage } from "./stage";

/** Lets the browser draw between two long pieces of work. Timers and frames may stand still in a test. */
const breathe = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(undefined);
  });

/**
 * Builds the board and the phone when their files are there; robot and laptop follow and are announced by `complete`.
 * Resolves to nothing when `signal` has stopped it meanwhile.
 */
export async function createScene(
  options: SceneOptions,
  signal: AbortSignal,
  loading: Promise<SceneAssets>,
): Promise<SceneApi | undefined> {
  const assets = await loading;
  if (signal.aborted) return undefined;
  const { events, reducedMotion } = options;
  let { language } = options;
  const say = (text: Localized) => text[language];
  const locale = () => (language === "en" ? "en-GB" : "tr-TR");
  const phone = new PhoneScreen({ say, locale, crewUpLogo: assets.appLogo }, reducedMotion, (app, page) => {
    events.onPhoneApp(app, page);
    events.onCloseView("phone", app !== null);
  });
  const demo = {
    draw: (context: CanvasRenderingContext2D, question: number, time: number) => {
      drawQuestion(context, question, time, say);
    },
    duration: questionDuration,
  };
  const stage = new Stage(options, assets, phone, demo, say);
  const { closeUp, world } = stage;
  let gone = false;
  const addModels = async () => {
    const { robot, speaker } = await loadModels();
    if (gone) return;
    stage.add(2, buildRobot(robot));
    await breathe();
    if (!gone) stage.add(3, buildLaptop(speaker));
  };
  const complete = addModels();
  return {
    complete,
    render: (motion, now) => {
      stage.render(motion, now);
    },
    state: () => ({ busy: stage.busy, refined: stage.picture.passes, closeView: closeUp.view }),
    wake: () => {
      stage.wake();
    },
    setNight: (night) => {
      stage.setNight(night);
    },
    setLanguage: (next) => {
      language = next;
      stage.relabel();
    },
    welcome: () => {
      stage.welcome();
    },
    openCloseView: (view) => {
      closeUp.open(view);
    },
    closeCloseView: () => {
      phone.showHome();
      closeUp.close();
    },
    openApp: (app) => {
      if (app) phone.showApp(app);
      else phone.showHome();
    },
    stepProject: (direction) => {
      stage.step(direction);
    },
    ask: (question) => {
      stage.ask(question);
    },
    board: (action, locked) => {
      stage.board(action, locked);
    },
    fetch: (item) => {
      stage.fetch(item);
    },
    items: () => world.drive.itemStates(),
    drive: (key, pressed) => {
      world.drive.press(key, pressed);
    },
    driveSpeed: () => world.drive.effort,
    drawStill: (settled, shadows, detail) => {
      stage.drawStill(settled, shadows, detail);
    },
    plainShadows: (plain) => {
      stage.plainShadows(plain);
    },
    dispose: (pageGone) => {
      gone = true;
      stage.dispose(pageGone);
    },
  };
}
