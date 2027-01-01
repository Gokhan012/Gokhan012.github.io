import { crewUpSample, phoneApps, phoneTexts } from "../../content/phone-apps";
import type { PhoneAppId } from "../contract";
import { box, dot, gradient, headFont, lines, textFont, write, type Draw, type Say } from "../drawing";
import { drawIcon } from "./icons";

export const WIDTH = 640;
export const HEIGHT = 1430;

export const appIds = Object.keys(phoneApps) as PhoneAppId[];
/** Where the icons are on the home screen. */
export const spots = appIds.map((id, i) => ({ id, x: 86 + (i % 2) * 258, y: 600 + (i >> 1) * 322, size: 210 }));

export const looks: Record<PhoneAppId, { accent: string; top: readonly [string, string] }> = {
  crewup: { accent: "#0070d6", top: ["#007aa8", "#0060c4"] },
  kutu: { accent: "#0f6b5e", top: ["#148272", "#06423c"] },
  robot: { accent: "#c24a08", top: ["#2c62c9", "#173f8f"] },
};

const DARK = "#14201e";
const PAPER = "#fbfaf7";

/** What every page needs. */
export interface PageSources {
  say: Say;
  /** For the date on the home screen. */
  locale(): string;
  crewUpLogo: HTMLImageElement;
}

export function timeNow() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}.${String(now.getMinutes()).padStart(2, "0")}`;
}

function paragraph(
  c: Draw,
  text: string,
  x: number,
  y: number,
  max: number,
  lineHeight: number,
  font: string,
  colour: string,
  align: CanvasTextAlign = "left",
) {
  c.font = font;
  let baseline = y;
  for (const line of lines(c, text, max)) {
    write(c, line, x, baseline, font, colour, align);
    baseline += lineHeight;
  }
  return baseline;
}

function statusBar(c: Draw, colour: string) {
  write(c, timeNow(), 52, 54, textFont(600, 28), colour);
  box(c, 530, 33, 46, 22, 7, colour);
  dot(c, WIDTH / 2, 42, 15, "#07090b");
}

function homeLine(c: Draw, colour: string) {
  box(c, 220, 1396, 200, 9, 5, colour);
}

function backButton(c: Draw) {
  dot(c, 76, 128, 40, "rgba(255,255,255,.2)");
  c.strokeStyle = "#fff";
  c.lineWidth = 7;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  c.moveTo(86, 108);
  c.lineTo(66, 128);
  c.lineTo(86, 148);
  c.stroke();
}

function icon(c: Draw, app: PhoneAppId, x: number, y: number, size: number, logo: HTMLImageElement) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.roundRect(0, 0, size, size, size * 0.24);
  c.clip();
  drawIcon(c, app, size, logo);
  c.restore();
}

function iconShadow(c: Draw, x: number, y: number, size: number, corner: number, shadow: [string, number, number]) {
  c.save();
  [c.shadowColor, c.shadowBlur, c.shadowOffsetY] = shadow;
  box(c, x, y, size, size, corner, "#223");
  c.restore();
}

export function drawHome(c: Draw, { say, locale, crewUpLogo }: PageSources) {
  c.fillStyle = gradient(c, 0, 0, 0, HEIGHT, "#1c2f5e", "#7a4a78", "#e88a5c", "#f6c48a");
  c.fillRect(0, 0, WIDTH, HEIGHT);
  for (const [y, h, colour] of [
    [1000, 120, "#a4566a"],
    [1110, 100, "#6b3a5e"],
    [1230, 90, "#33244a"],
  ] as const) {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(0, y + h * 0.5);
    c.bezierCurveTo(WIDTH * 0.25, y - h * 0.7, WIDTH * 0.45, y + h * 1.1, WIDTH * 0.7, y);
    c.bezierCurveTo(WIDTH * 0.85, y - h * 0.5, WIDTH * 0.95, y + h * 0.4, WIDTH, y + h * 0.1);
    c.lineTo(WIDTH, HEIGHT);
    c.lineTo(0, HEIGHT);
    c.fill();
  }
  statusBar(c, "#fff");
  const date = new Date().toLocaleDateString(locale(), { day: "numeric", month: "long", weekday: "long" });
  write(c, timeNow(), WIDTH / 2, 292, headFont(600, 190), "#fff", "center");
  write(c, date, WIDTH / 2, 352, textFont(500, 38), "#fff", "center");
  if (!spots.length) return homeLine(c, "#fff");
  box(c, 56, 420, WIDTH - 112, 112, 34, "rgba(12,18,40,.42)");
  write(c, say(phoneTexts.myApps), 92, 470, textFont(600, 34), "#fff");
  write(c, say(phoneTexts.tapAnIcon), 92, 511, textFont(500, 28), "rgba(255,255,255,.85)");
  for (const { id, x, y, size } of spots) {
    iconShadow(c, x, y, size, size * 0.24, ["rgba(10,8,30,.45)", 26, 12]);
    icon(c, id, x, y, size, crewUpLogo);
    const app = phoneApps[id];
    if (!app) continue;
    const name = say(app.name);
    c.font = textFont(600, 36);
    const room = c.measureText(name).width + 36;
    box(c, x + (size - room) / 2, y + size + 14, room, 54, 20, "rgba(12,18,40,.42)");
    write(c, name, x + size / 2, y + size + 52, textFont(600, 36), "#fff", "center");
  }
  homeLine(c, "#fff");
}

export function drawIntro(c: Draw, id: PhoneAppId, { say, crewUpLogo }: PageSources) {
  const app = phoneApps[id];
  if (!app) return;
  const { accent, top } = looks[id];
  c.fillStyle = PAPER;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = gradient(c, 0, 0, WIDTH, 470, ...top);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(WIDTH, 0);
  c.lineTo(WIDTH, 400);
  c.quadraticCurveTo(WIDTH / 2, 486, 0, 400);
  c.fill();
  statusBar(c, "#fff");
  backButton(c);
  iconShadow(c, WIDTH / 2 - 112, 140, 224, 54, ["rgba(0,0,0,.35)", 34, 16]);
  icon(c, id, WIDTH / 2 - 112, 140, 224, crewUpLogo);
  write(c, say(app.name), WIDTH / 2, 548, headFont(700, 92), DARK, "center");
  let y = paragraph(c, say(app.kind), WIDTH / 2, 600, 560, 42, textFont(600, 34), accent, "center");
  y = paragraph(c, say(app.description), 52, y + 26, 536, 46, textFont(500, 34), "#37423f") + 6;
  for (const point of app.points) {
    dot(c, 74, y + 2, 22, accent);
    c.strokeStyle = "#fff";
    c.lineWidth = 5;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(64, y + 2);
    c.lineTo(72, y + 10);
    c.lineTo(85, y - 7);
    c.stroke();
    y = paragraph(c, say(point), 114, y + 13, 480, 40, textFont(500, 32), DARK) + 22;
  }
  box(c, 40, 1096, 560, 112, 28, "#eeece5");
  write(c, say(app.state), 68, 1142, textFont(600, 30), DARK);
  write(c, say(app.tools), 68, 1184, textFont(500, 27), "#4d5854");
  box(c, 40, 1236, 560, 118, 36, accent);
  write(c, say(phoneTexts.about), WIDTH / 2, 1310, textFont(600, 42), "#fff", "center");
  homeLine(c, DARK);
}

export function drawAbout(c: Draw, id: PhoneAppId, { say, crewUpLogo }: PageSources) {
  const app = phoneApps[id];
  if (!app) return;
  const { accent, top } = looks[id];
  c.fillStyle = PAPER;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = gradient(c, 0, 0, WIDTH, 300, ...top);
  c.fillRect(0, 0, WIDTH, 300);
  statusBar(c, "#fff");
  backButton(c);
  icon(c, id, 146, 92, 132, crewUpLogo);
  write(c, say(app.name), 304, 164, headFont(700, 66), "#fff");
  write(c, say(phoneTexts.about), 306, 208, textFont(500, 31), "#fff");
  let y = 378;
  for (const { title, text } of app.about) {
    write(c, say(title), 48, y, headFont(700, 50), accent);
    y = paragraph(c, say(text), 48, y + 50, 544, 45, textFont(500, 33), "#2b3532") + 44;
  }
  c.fillStyle = "#dedbd2";
  c.fillRect(48, 1272, 544, 2);
  write(c, say(phoneTexts.tools), 48, 1314, textFont(600, 28), DARK);
  write(c, say(app.tools), 48, 1354, textFont(500, 28), "#4d5854");
  homeLine(c, DARK);
}

/** The sample screen of CrewUp that the laptop shows. */
export function drawCrewUpSample(c: Draw, say: Say) {
  const { title, summary, tasks, owed, amount, remind, tabs } = crewUpSample;
  c.fillStyle = "#f6f9fe";
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = gradient(c, 0, 0, 0, 520, "#ffb36b", "#ffd9b0", "#bfe4f2");
  c.fillRect(0, 0, WIDTH, 520);
  dot(c, 470, 250, 58, "#fff3dc");
  for (const [colour, p] of [
    ["#5e93a8", [360, 160, 250, 330, 350, 480, 430, 320]],
    ["#2b5a70", [450, 220, 350, 420, 440, 540, 490, 430]],
  ] as const) {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(0, p[0]);
    c.quadraticCurveTo(p[1], p[2], p[3], p[4]);
    c.quadraticCurveTo(p[5], p[6], WIDTH, p[7]);
    c.lineTo(WIDTH, 520);
    c.lineTo(0, 520);
    c.fill();
  }
  statusBar(c, "#1d1926");
  write(c, say(title), 44, 612, headFont(700, 82), "#10202c");
  write(c, say(summary), 46, 666, textFont(500, 33), "#4b5f70");
  for (const [i, { name, who, colour }] of tasks.entries()) {
    const y = 708 + i * 126;
    box(c, 36, y, 568, 110, 26, "#fff");
    c.strokeStyle = "#dce4f0";
    c.lineWidth = 2;
    c.stroke();
    box(c, 58, y + 29, 52, 52, 16, colour);
    write(c, say(name), 134, y + 68, textFont(600, 36), "#10202c");
    write(c, say(who), 580, y + 68, textFont(500, 30), "#4b5f70", "right");
  }
  box(c, 36, 1096, 568, 166, 32, "#0072dd");
  write(c, say(owed), 70, 1156, textFont(500, 31), "#fff");
  write(c, say(amount), 70, 1226, headFont(700, 66), "#fff");
  box(c, 410, 1144, 166, 70, 35, "#fff");
  write(c, say(remind), 493, 1190, textFont(600, 28), "#0072dd", "center");
  for (const [i, tab] of tabs.entries()) {
    write(c, say(tab), 88 + i * 155, 1338, textFont(i ? 500 : 600, 26), i ? "#5d7080" : "#006bd1", "center");
  }
  homeLine(c, "#10202c");
}
