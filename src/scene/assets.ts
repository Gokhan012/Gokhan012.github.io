import { unpackModel, type ModelFile } from "./models/files";

export interface SceneAssets {
  robot: ModelFile;
  speaker: ModelFile;
  /** Light recording of a photo studio (Poly Haven, CC0). */
  studio: HTMLImageElement;
  /** Fine surface grain of all materials. */
  grain: HTMLImageElement;
  appLogo: HTMLImageElement;
}

const images = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  let image = images.get(url);
  if (!image) {
    image = new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => {
        images.delete(url);
        reject(new Error(`${url} could not be loaded`));
      };
      element.src = url;
    });
    images.set(url, image);
  }
  return image;
}

async function loadModel(url: string): Promise<ModelFile> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return unpackModel(await response.text());
}

const ROOMS = ["kart", "telefon", "robot", "pc"] as const;

const roomImage = (room: (typeof ROOMS)[number], wide: boolean, night: boolean) =>
  loadImage(`/scene/${night ? "gece" : "oda"}-${room}-${wide ? "d" : "m"}.jpg`);

/** Room pictures of the four stops, for phones (m) or wide screens (d). */
export const roomImages = (wide: boolean, night: boolean) => ROOMS.map((room) => roomImage(room, wide, night));

/** The texts on the models are drawn once, so their fonts have to be there first. */
const fonts = () =>
  Promise.all(
    ['700 40px "Saira Condensed"', '600 40px "Saira Condensed"', "500 30px Saira", "600 30px Saira"].map((font) =>
      document.fonts.load(font, "ğüşıİö"),
    ),
  ).catch(() => undefined);

export const ASSET_COUNT = 5;

/** `onPart` is called once for each of the ASSET_COUNT parts the visitor sees arriving. */
export async function loadAssets(wide: boolean, night: boolean, onPart: () => void): Promise<SceneAssets> {
  const part = async <T>(loading: Promise<T>) => {
    const result = await loading;
    onPart();
    return result;
  };
  const [robot, speaker, studio, grain, , appLogo] = await Promise.all([
    part(loadModel("/scene/robot.txt")),
    part(loadModel("/scene/hoparlor.txt")),
    part(loadImage("/scene/isik.webp")),
    part(loadImage("/scene/yuzey.png")),
    // The other rooms follow when the scene stands.
    part(roomImage("kart", wide, night).catch(() => undefined)),
    loadImage("/images/crewup.png"),
    fonts(),
  ]);
  return { robot, speaker, studio, grain, appLogo };
}
