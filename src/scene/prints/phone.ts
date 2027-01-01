import { prints } from "../../content/laptop-slides";
import { contextOf, createCanvas, headFont, textFont, write, type Say } from "../drawing";
import { HALF_PI } from "../math";

const WIDTH = 740;
const LENGTH = 1640;

export const phoneBackCanvas = () => createCanvas(LENGTH, WIDTH);

/** Back cover of the phone, drawn upright onto the lying texture. */
export function drawPhoneBack(canvas: HTMLCanvasElement, say: Say) {
  const c = contextOf(canvas);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, LENGTH, WIDTH);
  c.setTransform(0, -1, 1, 0, 0, WIDTH);
  const paint = c.createLinearGradient(120, 0, 560, LENGTH);
  paint.addColorStop(0, "#14ad88");
  paint.addColorStop(0.3, "#0d8a84");
  paint.addColorStop(0.62, "#09556b");
  paint.addColorStop(1, "#0c4480");
  c.fillStyle = paint;
  c.beginPath();
  c.roundRect(2, 2, WIDTH - 4, LENGTH - 4, 84);
  c.fill();
  c.save();
  c.clip();
  // Light on the curved edges, then a wide slanted shine
  const edges = c.createLinearGradient(0, 0, WIDTH, 0);
  edges.addColorStop(0, "rgba(190,255,238,.5)");
  edges.addColorStop(0.05, "rgba(190,255,238,.05)");
  edges.addColorStop(0.5, "rgba(0,20,40,.12)");
  edges.addColorStop(0.95, "rgba(190,255,238,.05)");
  edges.addColorStop(1, "rgba(190,255,238,.5)");
  c.fillStyle = edges;
  c.fillRect(0, 0, WIDTH, LENGTH);
  c.translate(370, 560);
  c.rotate(-0.5);
  const shine = c.createLinearGradient(0, -330, 0, 330);
  shine.addColorStop(0, "rgba(210,255,246,0)");
  shine.addColorStop(0.5, "rgba(210,255,246,.16)");
  shine.addColorStop(1, "rgba(210,255,246,0)");
  c.fillStyle = shine;
  c.fillRect(-900, -330, 1800, 660);
  c.restore();
  write(c, "GA", WIDTH / 2, 800, headFont(700, 96), "rgba(226,240,250,.8)", "center");
  write(c, say(prints.author), WIDTH / 2, 1500, textFont(500, 34), "rgba(226,240,250,.7)", "center");
}

export const batteryCanvas = () => createCanvas(512, 496);

/** Label of the battery, seen while the phone is put together. */
export function drawBattery(canvas: HTMLCanvasElement, say: Say) {
  const c = contextOf(canvas);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 512, 496);
  c.translate(256, 248);
  c.rotate(HALF_PI);
  write(c, say(prints.battery), 0, -70, headFont(700, 64), "#d9dde2", "center");
  write(c, say(prints.rechargeable), 0, -14, textFont(500, 30), "#9da3ab", "center");
  c.strokeStyle = "#6d737b";
  c.lineWidth = 3;
  c.strokeRect(-190, 30, 380, 92);
  write(c, say(prints.warning), 0, 86, textFont(500, 22), "#9da3ab", "center");
}
