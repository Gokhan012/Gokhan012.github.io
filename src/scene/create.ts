import type { Slide } from "../content/laptop-slides";
import { loadAssets, roomImages } from "./assets";
import type { CloseView, DriveEvent, FetchItem, SceneApi, SceneOptions } from "./contract";
import { scene3d } from "./engine";
import { legacy } from "./legacy";
import { buildBoard } from "./models/board";
import { buildLaptop } from "./models/laptop";
import { buildPhone } from "./models/phone";
import { buildRobot } from "./models/robot";

/* eslint-disable */
export async function createScene(
  options: SceneOptions,
  signal: AbortSignal,
  onPart: () => void,
): Promise<SceneApi | undefined> {
  const wide = innerWidth >= 960;
  const assets = await loadAssets(wide, onPart);
  if (signal.aborted) return undefined;
  const { events, reducedMotion: calm, face } = options;
  const old = legacy();
  old.LANG = options.language;
  const phone = old.phoneOS({
    logo: assets.appLogo,
    calm,
    onChange: (app) => {
      events.onPhoneApp(app?.id ?? null, app?.page ?? "home");
      events.onCloseView("phone", !!app);
    },
  });
  const drive: Record<string, DriveEvent["type"]> = {
    ariyor: "approaching",
    tuttu: "grabbed",
    bitti: "done",
    engel: "blocked",
    geri: "returning",
    hazir: "ready",
  };
  const gl = scene3d(
    [buildBoard(), buildPhone(), buildRobot(assets.robot), buildLaptop(assets.speaker)],
    () => old.LANG,
    null,
    face.canvas,
    calm,
    (slide: Slide, n: number, all: number) => events.onProject({ title: slide.title, summary: slide.summary }, n, all),
    phone,
    (v: boolean | "next") => (v === "next" ? events.onFaceTap() : events.onCloseView("face", v)),
    assets.studio,
    assets.grain,
    (form: string, night: boolean) => roomImages(form === "d", night),
    (open: boolean) => events.onCloseView("laptop", open),
    (k: number, ev: string, x: unknown) => {
      if (ev === "gor") {
        const [item, cm] = (x as [string, number] | null) ?? [];
        events.onDrive({ type: "sees", item: (item || undefined) as FetchItem, distanceCm: item ? cm : undefined });
        return;
      }
      if (ev === "ac" || ev === "kapat") {
        const v = ev === "ac" ? k : (x as number);
        if (v === 4 || v === 5) events.onCloseView(v === 4 ? "drive" : "speaker", ev === "ac");
        return;
      }
      events.onDrive({ type: drive[ev]!, item: typeof x === "string" ? x : undefined } as DriveEvent);
    },
    (action: "kilit", locked: boolean) => events.onBoard(action, locked),
    (n: number, done: boolean) => events.onQuestion(n, !!done),
  );
  if (options.night) gl.night(true);
  const closeView = (): CloseView | null =>
    phone.open()
      ? "phone"
      : gl.faceOpen()
        ? "face"
        : gl.pcOpen()
          ? "laptop"
          : gl.auxOpen() === 4
            ? "drive"
            : gl.auxOpen() === 5
              ? "speaker"
              : null;
  return {
    render: (m, now) => gl.render({ a: m.from, b: m.to, t: m.progress }, face.frame, now),
    state: () => ({ busy: !!gl.busy(), refined: gl.fine(), closeView: closeView() }),
    wake: () => gl.wake(),
    setNight: (night) => gl.night(night),
    setLanguage: (language) => {
      old.LANG = language;
      gl.relabel();
    },
    welcome: () => gl.isik(),
    openCloseView: (view) => {
      if (view === "face") gl.face(true);
      else if (view === "laptop") gl.pc(true);
      else gl.aux(view === "drive" ? 4 : 5);
    },
    closeCloseView: () => {
      gl.app(null);
      gl.face(false);
      gl.pc(false);
      gl.aux(0);
    },
    openApp: (app) => gl.app(app),
    stepProject: (d) => gl.step(d),
    ask: (n) => gl.ask(n),
    board: (a) => gl.board(a),
    fetch: (item) => gl.fetch(item),
    itemsLeft: () => (Object.keys(gl.items()) as FetchItem[]).filter((k) => gl.items()[k].st === "yer"),
    drive: (key, pressed) => {
      gl.keys[key[0]!] = pressed ? 1 : 0;
    },
    driveSpeed: () => gl.hiz(),
    dispose: () => undefined,
  };
}
