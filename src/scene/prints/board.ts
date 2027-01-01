import { prints } from "../../content/laptop-slides";
import { contextOf, createCanvas, dot, headFont, path, write, type Draw, type Say } from "../drawing";
import { PIN_ROWS, PITCH } from "../models/board";

const WIDTH = 2000;
const HEIGHT = 1428;
/** Pixels per millimetre. */
const SCALE = WIDTH / 84;
const WHITE = "#eef2f5";
const TRACK = "#2a63a0";
const GOLD = "#d3a24a";
const HOLE = "#050d18";

type Point = readonly [x: number, y: number];
const px = (x: number) => 1000 + x * SCALE;
const py = (y: number) => 714 - y * SCALE;

/** Repeatable "random" numbers, so the holes are always in the same place. */
function numbers(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function track(c: Draw, points: readonly Point[], width = 5, mirrored = false) {
  c.strokeStyle = TRACK;
  c.lineWidth = width;
  path(
    c,
    points.map(([x, y]) => [px(mirrored ? -x : x), py(y)] as const),
  );
  c.stroke();
}

/** Front of the board: `colour` is what you see, `metal` tells the light which spots are metal. */
export function drawBoardFront(colour: HTMLCanvasElement, metal: HTMLCanvasElement, say: Say) {
  const c = contextOf(colour);
  const m = contextOf(metal);
  c.clearRect(0, 0, WIDTH, HEIGHT);
  m.fillStyle = "rgb(0,160,8)";
  m.fillRect(0, 0, metal.width, metal.height);
  c.lineJoin = c.lineCap = "round";

  const pad = (x: number, y: number, radius: number, hole: number) => {
    dot(c, px(x), py(y), radius * SCALE, GOLD);
    dot(c, px(x), py(y), hole * SCALE, HOLE);
    dot(m, px(x) / 2, py(y) / 2, (radius * SCALE) / 2, "rgb(0,70,255)");
  };

  // Copper areas and tracks
  c.fillStyle = "rgba(42,99,160,.13)";
  const areas: Point[][] = [
    [
      [-41, -7],
      [-27, -7],
      [-17, -24],
      [-17, -29],
      [-41, -29],
    ],
    [
      [18, 16],
      [40, 16],
      [40, 22],
      [12, 22],
      [12, 18],
    ],
    [
      [-41, 20],
      [-31, 20],
      [-31, 29],
      [-41, 29],
    ],
  ];
  for (const area of areas) {
    path(
      c,
      area.map(([x, y]) => [px(x), py(y)] as const),
    );
    c.fill();
  }
  for (let i = 0; i < 14; i++) {
    const x = 14 + (i - 6.5) * PITCH;
    if (i < 8) {
      const h = 2 + (i - 3.5) * PITCH;
      track(c, [
        [x, -15],
        [x, -17 - (8 - i) * 0.55],
        [h + (x - h) * 0.15, -20.5 - (8 - i) * 0.2],
        [h, -24],
      ]);
    } else {
      const h = 24.5 + (i - 8 - 2.5) * PITCH;
      track(c, [
        [x, -15],
        [x, -18 - (i - 8) * 0.5],
        [h, -22],
        [h, -24],
      ]);
    }
    const left = i < 7;
    const t = left ? -5 + (i + 1 - 4.5) * PITCH : 22.6 + (i - 7 - 3.5) * PITCH;
    track(c, [
      [x, -7],
      [x, -3 - Math.abs(i - 6.5) * 0.35],
      [x - (left ? 4 : -1), 1 + i * 0.5],
      [t + (left ? 2.2 : -1), 17 + (i % 4) * 0.9],
      [t, 22],
      [t, 24],
    ]);
  }
  track(
    c,
    [
      [-20, 8],
      [-20, 3],
      [-14, -2],
      [-4, -6],
      [-4, -8.6],
    ],
    6,
  );
  for (let i = 0; i < 4; i++)
    track(
      c,
      [
        [-24, 11 + i],
        [-30, 11 + i],
      ],
      6,
    );
  track(
    c,
    [
      [-29, -15],
      [-26, -15],
      [-22, -13],
    ],
    16,
  );
  track(
    c,
    [
      [-22, -7],
      [-24, -4],
    ],
    16,
  );
  track(
    c,
    [
      [-24, 3],
      [-24, 6],
      [-12, 6],
      [-12, 21],
    ],
    9,
  );

  // Holes
  const next = numbers(11);
  for (let i = 0; i < 90; i++) {
    const x = next() * 78 - 39;
    pad(x, next() * 42 - 21, 0.38, 0.17);
  }
  for (const x of [-38.4, 38.4]) for (const y of [-26.4, 26.4]) pad(x, y, 2.7, 1.6);
  for (const [middle, count, y] of PIN_ROWS) {
    for (let i = 0; i < count; i++) pad(middle + (i - (count - 1) / 2) * PITCH, y, 0.95, 0.45);
  }

  // Outlines and names
  c.strokeStyle = WHITE;
  c.lineWidth = 4;
  for (const [middle, count, y] of PIN_ROWS) {
    const width = count * PITCH + 0.8;
    c.strokeRect(px(middle - count * 1.27 - 0.4), py(y + 1.8), width * SCALE, 3.6 * SCALE);
  }
  for (const y of [-19.5, -10.5]) {
    c.beginPath();
    c.arc(px(-22), py(y), 4.1 * SCALE, 0, 7);
    c.stroke();
  }
  c.strokeRect(px(18), py(15), 20 * SCALE, 15 * SCALE);
  c.strokeRect(px(-24.8), py(17.3), 9.6 * SCALE, 9.6 * SCALE);

  const small = headFont(600, 32);
  const row = (middle: number, y: number, names: string) => {
    const list = names.split(" ");
    for (const [i, name] of list.entries()) {
      if (name === "-") continue;
      write(c, name, px(middle + (i - (list.length - 1) / 2) * PITCH), py(y), small, WHITE, "center");
    }
  };
  row(-5, 22.2, "SDA SCL REF G 13 12 11 10 9 8");
  row(22.6, 22.2, "7 6 5 4 3 2 1 0");
  row(2, -23.4, "- REF RST 3V 5V G G VIN");
  row(24.5, -23.4, "A0 A1 A2 A3 A4 A5");
  write(c, say(prints.board), px(5.5), py(9.6), headFont(700, 92), WHITE, "center");
  write(c, say(prints.version), px(5.5), py(7), headFont(500, 42), WHITE, "center");
  write(c, say(prints.reset), px(-27), py(19.6), small, WHITE, "center");
  for (const [text, y] of [
    [say(prints.power), 14.5],
    [say(prints.data), 11.5],
    ["L", 8.5],
  ] as const) {
    write(c, text, px(-12), py(y), headFont(600, 30), WHITE, "right");
  }
  write(c, "7-12V", px(-27.6), py(-23), headFont(600, 36), WHITE, "center");
}

/** Back of the board. It is seen from behind, so x is mirrored. */
export function drawBoardBack(canvas: HTMLCanvasElement, say: Say) {
  const c = contextOf(canvas);
  c.clearRect(0, 0, WIDTH, HEIGHT);
  c.lineJoin = c.lineCap = "round";
  const line = (points: readonly Point[]) => {
    track(c, points, 5, true);
  };
  const x0 = (x: number) => px(-x);
  const next = numbers(5);
  for (let i = 0; i < 14; i++) {
    const x = 14 + (i - 6.5) * PITCH;
    const t = i < 7 ? -5 + (i + 3 - 4.5) * PITCH : 22.6 + (i - 7 - 3.5) * PITCH;
    line([
      [x, -7.2],
      [x, -2 + (i % 5) * 0.8],
      [t, 6 + (i % 4)],
      [t, 26],
    ]);
  }
  for (let i = 0; i < 6; i++) {
    const x = 24.5 + (i - 2.5) * PITCH;
    line([
      [x, -26],
      [x, -20 + i * 0.6],
      [36, -17 + i * 0.7],
      [40, -12 + i * 0.8],
    ]);
  }
  for (let i = 0; i < 5; i++) {
    line([
      [-8.8, 3 + i * 1.6],
      [-4, 3 + i * 1.6],
      [-2 + i, -6],
      [-2 + i, -22],
      [2 + (i - 3.5) * PITCH, -26],
    ]);
  }
  c.fillStyle = "rgba(42,99,160,.12)";
  c.fillRect(x0(-18), py(-8), 20 * SCALE, 20 * SCALE);
  for (let i = 0; i < 80; i++) {
    const x = x0(next() * 76 - 38);
    const y = py(next() * 42 - 21);
    dot(c, x, y, 9, GOLD);
    dot(c, x, y, 4, HOLE);
  }
  for (const x of [-38.4, 38.4]) {
    for (const y of [-26.4, 26.4]) {
      dot(c, x0(x), py(y), 2.7 * SCALE, GOLD);
      dot(c, x0(x), py(y), 1.6 * SCALE, HOLE);
    }
  }
  write(c, say(prints.board), x0(20), py(7), headFont(700, 112), WHITE, "center");
  write(c, say(prints.design), x0(20), py(3.6), headFont(500, 54), WHITE, "center");
  write(c, say(prints.place), x0(20), py(0.9), headFont(500, 46), WHITE, "center");
}

export const boardCanvas = () => createCanvas(WIDTH, HEIGHT);
export const boardMetalCanvas = () => createCanvas(WIDTH / 2, HEIGHT / 2);

/** The print on the chip. */
export const chipCanvas = () => createCanvas(1400, 290);
export function drawChip(canvas: HTMLCanvasElement, say: Say) {
  const c = contextOf(canvas);
  write(c, say(prints.chip), 700, 130, "700 104px sans-serif", "#b4b8bc", "center");
  write(c, say(prints.spec), 700, 225, "500 70px sans-serif", "#94989c", "center");
  dot(c, 0, 145, 62, "#070809");
  dot(c, 110, 235, 17, "#94989c");
}
