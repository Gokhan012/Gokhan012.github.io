import { slides, type Slide } from "../../content/laptop-slides";
import { box, contextOf, headFont, lines, textFont, write, type Draw, type Say } from "../drawing";
import { looks, type PictureSources } from "./pictures";

export const SCREEN = { width: 1440, height: 900 };

const clockText = () => new Date().toTimeString().slice(0, 5).replace(":", ".");

/** Writes a text in lines and returns the height of the next line. */
function paragraph(c: Draw, text: string, x: number, y: number, max: number, step: number) {
  for (const line of lines(c, text, max)) {
    c.fillText(line, x, y);
    y += step;
  }
  return y;
}

/** The details of a project. The letters are large, so they can be read on a phone too. */
function drawDetails(c: Draw, slide: Slide, index: number, say: Say, sources: PictureSources) {
  const { picture, accent, ink } = looks[slide.id];
  const colour = ink ?? "#fff";
  c.save();
  c.translate(1058, 44);
  c.scale(0.5, 0.5);
  picture(c, [0, 0, 620, 600], say, sources);
  c.restore();
  const size = slide.title.tr.length > 14 ? 100 : 120;
  write(c, say(slide.title), 60, 136, headFont(700, size), colour);
  c.font = textFont(500, 47);
  let y = paragraph(c, say(slide.about), 62, 212, 940, 58);
  y = Math.max(y + 22, 436);
  for (const point of slide.points) {
    box(c, 62, y - 31, 24, 24, 7, accent);
    c.font = textFont(600, 48);
    c.fillStyle = colour;
    y = paragraph(c, say(point), 112, y, 1270, 60) + 12;
  }
  const tools = say(slide.allTools);
  c.font = textFont(600, 40);
  const width = c.measureText(tools).width + 56;
  box(c, 60, 714, width, 68, 34, ink ? "rgba(0,0,0,.09)" : "rgba(255,255,255,.13)");
  write(c, tools, 88, 762, textFont(600, 40), colour);
  write(c, `‹  ${index + 1} / ${slides.length}  ›`, 1384, 764, textFont(700, 52), colour, "right");
}

function drawSlide(c: Draw, slide: Slide, index: number, say: Say, sources: PictureSources) {
  const { picture, accent, accentText = accent, ink = "#fff" } = looks[slide.id];
  c.font = headFont(700, 124);
  const title = lines(c, say(slide.title), 600);
  c.font = textFont(500, 46);
  const summary = lines(c, say(slide.summary), 580);
  let y = 416 - (title.length * 120 + summary.length * 60 + 90) / 2 + 96;
  for (const line of title) {
    write(c, line, 70, y, headFont(700, 124), ink);
    y += 120;
  }
  y -= 44;
  for (const line of summary) {
    write(c, line, 72, y, textFont(500, 46), ink);
    y += 60;
  }
  write(c, say(slide.tools), 72, y + 26, textFont(600, 38), accentText);
  c.save();
  picture(c, [740, 96, 620, 600], say, sources);
  c.restore();
  for (const i of slides.keys()) {
    const active = i === index;
    const x = 720 - slides.length * 22 + i * 44;
    box(c, x, 790, active ? 34 : 16, 16, 8, active ? accent : "rgba(128,140,150,.55)");
  }
}

function drawTaskbar(c: Draw, accent: string, dark: boolean) {
  const ink = dark ? "#e8edf4" : "#23272e";
  box(c, 0, 842, 1440, 58, 0, dark ? "rgba(6,9,14,.72)" : "rgba(255,255,255,.78)");
  box(c, 520, 851, 40, 40, 10, accent);
  write(c, "GA", 540, 881, headFont(700, 26), dark ? "#0b0f16" : "#fff", "center");
  box(c, 578, 857, 32, 28, 5, "#e9b44c");
  box(c, 578, 853, 16, 10, 3, "#c98f2b");
  box(c, 628, 853, 36, 36, 8, "#2f6fd0");
  write(c, "‹›", 646, 879, textFont(700, 26), "#fff", "center");
  box(c, 682, 853, 36, 36, 8, "#20242b");
  write(c, ">_", 700, 879, textFont(700, 20), "#8ff0c8", "center");
  box(c, 736, 853, 36, 36, 18, "#3fa36b");
  box(c, 746, 863, 16, 16, 8, "#fff");
  for (let i = 0; i < 3; i++) box(c, 1196 + i * 9, 876 - i * 6, 6, 8 + i * 6, 2, ink);
  box(c, 1236, 862, 34, 18, 5, ink);
  write(c, clockText(), 1412, 880, textFont(600, 28), ink, "right");
}

/** What the laptop shows: a slide, the details of a project, or something drawn by `content`. */
export function drawPage(
  canvas: HTMLCanvasElement,
  index: number,
  mode: "slide" | "details" | ((c: Draw) => void),
  say: Say,
  sources: PictureSources,
) {
  const slide = slides[index];
  if (!slide) return;
  const { background, accent, ink } = looks[slide.id];
  const c = contextOf(canvas);
  c.setTransform(1, 0, 0, 1, 0, 0);
  box(c, 0, 0, SCREEN.width, SCREEN.height, 0, background);
  if (typeof mode === "function") mode(c);
  else (mode === "details" ? drawDetails : drawSlide)(c, slide, index, say, sources);
  drawTaskbar(c, accent, !ink);
}
