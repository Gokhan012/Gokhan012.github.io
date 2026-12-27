import { loadAssets } from "./assets";
import type { SceneApi, SceneOptions } from "./contract";
import { legacy } from "./legacy";
import { Stage } from "./stage";

/** Loads everything and builds the scene. Resolves to nothing when `signal` has stopped it meanwhile. */
export async function createScene(
  options: SceneOptions,
  signal: AbortSignal,
  onPart: () => void,
): Promise<SceneApi | undefined> {
  const assets = await loadAssets(innerWidth >= 960, onPart);
  if (signal.aborted) return undefined;
  const { events, reducedMotion } = options;
  const old = legacy();
  let { language } = options;
  old.LANG = language;
  const phone = old.phoneOS({
    logo: assets.appLogo,
    calm: reducedMotion,
    onChange: (app) => {
      events.onPhoneApp(app?.id ?? null, app?.page ?? "home");
      events.onCloseView("phone", app !== null);
    },
  });
  const demo = {
    draw: (context: CanvasRenderingContext2D, question: number, time: number) => {
      old.DENE.draw(context, question, time);
    },
    duration: (question: number) => old.DENE.son(question),
  };
  const stage = new Stage(options, assets, phone, demo, (text) => text[language]);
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
      old.LANG = language = next;
      stage.relabel();
    },
    welcome: () => {
      stage.welcome();
    },
    openCloseView: (view) => {
      closeUp.open(view);
    },
    closeCloseView: () => {
      phone.home();
      closeUp.close();
    },
    openApp: (app) => {
      if (app) phone.to("intro", app);
      else phone.home();
    },
    stepProject: (direction) => {
      stage.step(direction);
    },
    ask: (question) => {
      stage.ask(question);
    },
    board: (action) => {
      stage.board(action);
    },
    fetch: (item) => {
      stage.fetch(item);
    },
    itemsLeft: () => world.drive.itemsLeft(),
    drive: (key, pressed) => {
      world.drive.press(key, pressed);
    },
    driveSpeed: () => world.drive.effort,
    dispose: () => {
      stage.dispose();
    },
  };
}
