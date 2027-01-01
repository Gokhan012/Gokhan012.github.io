import { loadModels, type SceneAssets } from "./assets";
import type { Localized } from "../content/types";
import type { SceneApi, SceneOptions } from "./contract";
import { buildLaptop } from "./models/laptop";
import { buildRobot } from "./models/robot";
import { drawQuestion, questionDuration } from "./laptop/question";
import { PhoneScreen } from "./phone/screen";
import { breathe } from "./programs";
import { Stage } from "./stage";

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
    await stage.add(2, buildRobot(robot));
    await breathe();
    if (!gone) await stage.add(3, buildLaptop(speaker));
  };
  const complete = addModels();
  complete.catch(() => undefined); // whoever gets the scene handles it
  const end = (pageGone?: boolean) => {
    gone = true;
    stage.dispose(pageGone);
  };
  const abort = () => {
    end();
  };
  signal.addEventListener("abort", abort, { once: true });
  try {
    await stage.prepare();
  } catch (error) {
    if (!gone) end(true);
    throw error;
  } finally {
    signal.removeEventListener("abort", abort);
  }
  // `abort` has cleaned up already
  if (signal.aborted) return undefined;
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
    plainShadows: (plain, wide) => {
      stage.plainShadows(plain, wide);
    },
    dispose: end,
  };
}
