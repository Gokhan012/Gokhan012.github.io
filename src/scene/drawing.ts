import { CanvasTexture, LuminanceFormat, sRGBEncoding } from "three";

import type { Localized } from "../content/types";

export type Draw = CanvasRenderingContext2D;
/** Picks the text of the current language. */
export type Say = (text: Localized) => string;

export const headFont = (weight: number, size: number) => `${weight} ${size}px 'Saira Condensed',sans-serif`;
export const textFont = (weight: number, size: number) => `${weight} ${size}px Saira,sans-serif`;
export const codeFont = (weight: number, size: number) => `${weight} ${size}px ui-monospace,Menlo,Consolas,monospace`;

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function contextOf(canvas: HTMLCanvasElement): Draw {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D drawing is not available");
  return context;
}

export function textureOf(canvas: HTMLCanvasElement, colour = true) {
  const texture = new CanvasTexture(canvas);
  if (colour) texture.encoding = sRGBEncoding;
  texture.anisotropy = 8; // three lowers it to what the graphics card can do
  return texture;
}

/** For pictures that are drawn once: gives the canvas back as soon as the graphics card has its copy. */
export function drawnOnce(texture: CanvasTexture) {
  const canvas = texture.image as HTMLCanvasElement;
  texture.onUpdate = () => {
    canvas.width = canvas.height = 0;
  };
  return texture;
}

/** A grey picture needs one byte per pixel instead of four. */
export function greyTextureOf(canvas: HTMLCanvasElement) {
  const texture = textureOf(canvas, false);
  texture.format = LuminanceFormat;
  return texture;
}

export function box(
  c: Draw,
  x: number,
  y: number,
  width: number,
  height: number,
  corner: number,
  fill: string | CanvasGradient,
) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, width, height, corner);
  c.fill();
}

export function dot(c: Draw, x: number, y: number, radius: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, radius, 0, 7);
  c.fill();
}

export function write(
  c: Draw,
  text: string,
  x: number,
  y: number,
  font: string,
  colour: string,
  align: CanvasTextAlign = "left",
) {
  c.font = font;
  c.fillStyle = colour;
  c.textAlign = align;
  c.fillText(text, x, y);
}

/** Breaks a text into lines no wider than `max`, with the font that is set now. */
export function lines(c: Draw, text: string, max: number): string[] {
  const result: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && c.measureText(`${line} ${word}`).width > max) {
      result.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  result.push(line);
  return result;
}

export function path(c: Draw, points: readonly (readonly [number, number])[]) {
  c.beginPath();
  for (const [i, [x, y]] of points.entries()) {
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
}

/** A gradient whose colours are spread evenly. */
export function gradient(c: Draw, x: number, y: number, toX: number, toY: number, ...colours: string[]) {
  const result = c.createLinearGradient(x, y, toX, toY);
  for (const [i, colour] of colours.entries()) result.addColorStop(i / (colours.length - 1), colour);
  return result;
}
