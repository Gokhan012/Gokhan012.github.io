import { prints } from "../../content/laptop-slides";
import type { Say } from "../drawing";
import { contextOf, createCanvas, headFont, path, textFont, write } from "../drawing";
import { keys } from "../models/laptop";

/** Colour of the keyboard light from left (0) to right (1). */
export const rainbow = (share: number) => Math.round(318 - share * 132);

const letters = (text: string) => text.split("");
/** Key caps in the order of `keys`; the space bar and the unused arrow keys stay blank. */
const KEY_NAMES = [
  "Esc",
  ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
  "Prt",
  "Del",
  ...letters('"1234567890*-'),
  "Sil",
  "Tab",
  ...letters("QWERTYUIOPĞÜ"),
  ",",
  "Caps",
  ...letters("ASDFGHJKLŞİ"),
  "Enter",
  "Shift",
  ...letters("ZXCVBNMÖÇ."),
  "Shift",
  "Ctrl",
  "Fn",
  "Alt",
  "Alt",
  "",
  "AltGr",
  "Fn",
  "Ctrl",
  "‹",
  "",
  "›",
  "",
];
const KEYBOARD_WIDTH = 2048;
const KEYBOARD_HEIGHT = 736;

export const keyboardCanvas = () => createCanvas(KEYBOARD_WIDTH, KEYBOARD_HEIGHT);

export function drawKeyboard(canvas: HTMLCanvasElement) {
  const c = contextOf(canvas);
  const scale = KEYBOARD_WIDTH / 312;
  c.clearRect(0, 0, KEYBOARD_WIDTH, KEYBOARD_HEIGHT);
  c.shadowBlur = 9;
  c.textAlign = "center";
  for (const [i, [x, z, , depth]] of keys.entries()) {
    const name = KEY_NAMES[i] ?? "";
    const single = name.length === 1;
    c.font = single ? textFont(600, 46) : textFont(500, depth < 12 ? 25 : 28);
    const hue = rainbow((x + 156) / 312);
    c.shadowColor = `hsl(${hue},100%,62%)`;
    c.fillStyle = `hsl(${hue},100%,86%)`;
    c.fillText(name, (x + 156) * scale, (z + 56) * scale + (single ? 16 : 9));
  }
  c.shadowBlur = 0;
}

export const lidCanvas = () => createCanvas(1420, 960);

export function drawLid(canvas: HTMLCanvasElement, say: Say) {
  const c = contextOf(canvas);
  c.clearRect(0, 0, 1420, 960);
  write(c, "GA", 1060, 520, headFont(700, 190), "rgba(214,226,236,.85)", "center");
  write(c, say(prints.author), 1060, 590, textFont(500, 44), "rgba(214,226,236,.6)", "center");
}

/** Arrows on the two halves of the touchpad. */
export function touchpadPrint() {
  const canvas = createCanvas(680, 390);
  const c = contextOf(canvas);
  c.strokeStyle = "rgba(210,222,232,.75)";
  c.lineWidth = 11;
  c.lineCap = c.lineJoin = "round";
  for (const side of [-1, 1]) {
    path(c, [
      [340 + side * 196, 150],
      [340 + side * 240, 195],
      [340 + side * 196, 240],
    ]);
    c.stroke();
  }
  c.lineWidth = 4;
  c.strokeStyle = "rgba(210,222,232,.3)";
  path(c, [
    [340, 60],
    [340, 330],
  ]);
  c.stroke();
  return canvas;
}

/** The keyboard colours from left to right. */
export function rainbowStrip(width: number, height: number, lightness: number) {
  const canvas = createCanvas(width, height);
  const c = contextOf(canvas);
  const fill = c.createLinearGradient(0, 0, width, 0);
  for (let i = 0; i <= 8; i++) fill.addColorStop(i / 8, `hsl(${rainbow(i / 8)},100%,${lightness}%)`);
  c.fillStyle = fill;
  c.fillRect(0, 0, width, height);
  return canvas;
}

export function rainbowSpot(share: number) {
  const canvas = createCanvas(4, 4);
  const c = contextOf(canvas);
  c.fillStyle = `hsl(${rainbow(share)},100%,66%)`;
  c.fillRect(0, 0, 4, 4);
  return canvas;
}

/** The keyboard colours on the table around the laptop, fading outwards. */
export function tableGlow() {
  const width = 256;
  const height = 192;
  const canvas = rainbowStrip(width, height, 60);
  const c = contextOf(canvas);
  const pixels = c.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = Math.max(0, Math.abs(x - 127.5) / 127.5 - 0.74) / 0.26;
      const dy = Math.max(0, Math.abs(y - 95.5) / 95.5 - 0.7) / 0.3;
      const near = Math.max(0, 1 - Math.hypot(dx, dy));
      pixels.data[(y * width + x) * 4 + 3] = 255 * near * near * 0.62;
    }
  }
  c.putImageData(pixels, 0, 0);
  return canvas;
}

/** White rounded area on black: the part of a screen that is lit. */
export function screenMask(width: number, height: number, corner: number) {
  const canvas = createCanvas(width, height);
  const c = contextOf(canvas);
  c.fillStyle = "#000";
  c.fillRect(0, 0, width, height);
  c.fillStyle = "#fff";
  c.beginPath();
  c.roundRect(0, 0, width, height, corner);
  c.fill();
  return canvas;
}
