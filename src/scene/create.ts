import type { SceneAssets } from "./assets";
import type { Localized } from "../content/types";
import type { SceneApi, SceneOptions } from "./contract";
import { drawQuestion, questionDuration } from "./laptop/question";
import { PhoneScreen } from "./phone/screen";
import { Stage } from "./stage";

/** Builds the scene when its files are there. Resolves to nothing when `signal` has stopped it meanwhile. */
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
  return {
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
    dispose: (pageGone) => {
      stage.dispose(pageGone);
    },
  };
}
