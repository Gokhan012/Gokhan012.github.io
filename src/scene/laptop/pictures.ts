import { slideTexts } from "../../content/laptop-slides";
import type { ProjectId } from "../../content/types";
import { box, codeFont, dot, headFont, path, textFont, write, type Draw, type Say } from "../drawing";
import { PI } from "../math";

export interface PictureSources {
  /** Sample screen of the CrewUp app, 640 x 1430. */
  crewUp: HTMLCanvasElement;
  face: HTMLCanvasElement;
}

/** Draws the picture of a project into the given area. */
type Picture = (c: Draw, area: readonly [number, number, number, number], say: Say, sources: PictureSources) => void;

const tanikode: Picture = (c, [x, y, w, h], say) => {
  box(c, x, y, w, h, 24, "#14213a");
  box(c, x, y + 138, w, 62, 0, "#1f3d63");
  const code = [
    ["var ara = sepet.", "Topla", "();"],
    ["var indirim = ", "IndirimBul", "(uye);"],
    ["return ara - indirim;"],
  ];
  c.font = codeFont(500, 31);
  c.textAlign = "left";
  for (const [i, words] of code.entries()) {
    let at = x + 36;
    for (const [k, word] of words.entries()) {
      c.fillStyle = k === 1 ? "#ffd479" : "#d7e3f5";
      c.fillText(word, at, y + 100 + i * 80);
      at += c.measureText(word).width;
    }
  }
  box(c, x + 30, y + h - 190, w - 60, 160, 18, "#0a1220");
  write(c, say(slideTexts.question), x + 58, y + h - 126, textFont(600, 38), "#39c5ee");
  write(c, say(slideTexts.proof), x + 58, y + h - 68, textFont(500, 36), "#7fe0b0");
};

const fiksera: Picture = (c, [x, y, w, h], say) => {
  for (const [i, [votes, colour]] of (
    [
      [128, "#c94a17"],
      [94, "#2f7f79"],
      [71, "#8a4fb0"],
    ] as const
  ).entries()) {
    const top = y + i * (h / 3);
    box(c, x, top, w, h / 3 - 24, 24, "#fff");
    box(c, x + 26, top + 34, 96, h / 3 - 92, 18, colour);
    write(c, "▲", x + 74, top + 86, textFont(600, 34), "#fff", "center");
    write(c, String(votes), x + 74, top + 128, headFont(700, 40), "#fff", "center");
    write(c, say(slideTexts.ideas[i] ?? slideTexts.ideas[0]), x + 150, top + 92, textFont(600, 40), "#2a1a12");
    box(c, x + 150, top + 118, ((w - 190) * votes) / 150, 16, 8, colour);
  }
};

const crewup: Picture = (c, [x, y, w, h], _say, { crewUp }) => {
  c.save();
  c.beginPath();
  c.rect(x, y - 70, w, h + 140);
  c.clip();
  c.translate(x + w / 2, y + h / 2 + 70);
  c.rotate(0.1);
  const height = h * 1.32;
  const k = height / 1430;
  box(c, -320 * k - 14, -height / 2 - 14, 640 * k + 28, height + 28, 52, "#0b0d10");
  c.beginPath();
  c.roundRect(-320 * k, -height / 2, 640 * k, height, 40);
  c.clip();
  c.drawImage(crewUp, -320 * k, -height / 2, 640 * k, height);
  c.restore();
};

const robot: Picture = (c, [x, y, w, h], _say, { face }) => {
  const height = w * 0.45;
  const top = y + (h - height) / 2;
  box(c, x - 14, top - 14, w + 28, height + 28, 54, "#e85f0c");
  c.save();
  c.beginPath();
  c.roundRect(x + 6, top + 6, w - 12, height - 12, 36);
  c.clip();
  c.drawImage(face, x + 6, top + 6, w - 12, height - 12);
  c.restore();
};

const speaker: Picture = (c, [x, y, w, h]) => {
  const height = w * 0.46;
  const top = y + (h - height) / 2;
  box(c, x, top, w, height, 34, "#f7f7f4");
  for (const k of [0, 1]) {
    box(c, x + 24 + k * (w * 0.735), top + 34, w * 0.2, height - 68, 20, "#2c3035");
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 7; j++) {
        dot(c, x + 48 + k * w * 0.735 + i * (w * 0.035), top + 66 + (j * (height - 130)) / 6, 5, "#565c64");
      }
    }
  }
  box(c, x + w * 0.285, top + 34, w * 0.43, height - 68, 14, "#14161a");
  box(c, x + w * 0.32, top + 78, w * 0.15, w * 0.15, 10, "#e7a33c");
  for (let i = 0; i < 3; i++) box(c, x + w * 0.5, top + 92 + i * 32, w * (0.17 - i * 0.04), 12, 6, "#eef1f5");
};

const kutu: Picture = (c, [x, y, w, h], say) => {
  const left = x + w * 0.1;
  const top = y + h * 0.3;
  const width = w * 0.8;
  const height = h * 0.6;
  box(c, left, top - 70, width, 96, 26, "#d9a648");
  box(c, left, top, width, height, 26, "#f0c26a");
  box(c, left + width * 0.15, top + 46, width * 0.7, 104, 12, "#12352f");
  write(c, say(slideTexts.unlocked), x + w / 2, top + 118, headFont(600, 58), "#8ff0c8", "center");
  // Open padlock
  c.strokeStyle = "#4a3410";
  c.lineWidth = 16;
  c.beginPath();
  c.arc(x + w / 2, top + height * 0.66, 34, PI, 2.3 * PI - PI * 0.3);
  c.stroke();
  box(c, x + w / 2 - 52, top + height * 0.66, 104, 82, 14, "#4a3410");
  // Bluetooth waves
  c.strokeStyle = "#fff";
  c.lineWidth = 9;
  for (const radius of [40, 72, 104]) {
    c.beginPath();
    c.arc(x + w * 0.86, y + h * 0.12, radius, -0.9, 0.9);
    c.stroke();
  }
};

const turnike: Picture = (c, [x, y, w, h], say) => {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const k = h * 0.42;
  c.fillStyle = "#e9c3a0";
  c.beginPath();
  c.ellipse(cx, cy, k * 0.62, k * 0.8, 0, 0, 7);
  c.fill();
  c.fillStyle = "#3a261c";
  c.beginPath();
  c.ellipse(cx, cy - k * 0.5, k * 0.66, k * 0.42, 0, PI, 0);
  c.fill();
  for (const side of [-1, 1]) dot(c, cx + side * k * 0.24, cy - k * 0.06, 13, "#22160f");
  c.strokeStyle = "#22160f";
  c.lineWidth = 9;
  c.lineCap = "round";
  c.beginPath();
  c.arc(cx, cy + k * 0.22, k * 0.2, 0.3, 2.84);
  c.stroke();
  // Corners of the search frame
  c.strokeStyle = "#5fe3b1";
  c.lineWidth = 12;
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      path(c, [
        [cx + a * k * 0.92, cy + b * k * 0.6],
        [cx + a * k * 0.92, cy + b * k],
        [cx + a * k * 0.52, cy + b * k],
      ]);
      c.stroke();
    }
  }
  box(c, cx - 150, cy + k * 1.04, 300, 66, 33, "#5fe3b1");
  write(c, say(slideTexts.live), cx, cy + k * 1.04 + 45, textFont(600, 34), "#0c2a22", "center");
};

const smart: Picture = (c, [x, y, w, h], say) => {
  const fill = c.createLinearGradient(x, y, x + w, y + h);
  fill.addColorStop(0, "#2f7f9c");
  fill.addColorStop(1, "#d9825a");
  box(c, x, y + 20, w, h - 40, 22, fill);
  c.fillStyle = "rgba(8,10,14,.55)";
  c.beginPath();
  c.roundRect(x, y + 20, w, h - 40, 22);
  c.rect(x + w * 0.22, y + h * 0.26, w * 0.56, h * 0.46);
  c.fill("evenodd");
  c.setLineDash([18, 12]);
  c.strokeStyle = "#fff";
  c.lineWidth = 6;
  c.strokeRect(x + w * 0.22, y + h * 0.26, w * 0.56, h * 0.46);
  c.setLineDash([]);
  c.fillStyle = "#fff";
  for (const a of [0.22, 0.78]) for (const b of [0.26, 0.72]) c.fillRect(x + w * a - 11, y + h * b - 11, 22, 22);
  box(c, x + w * 0.56, y + h * 0.76, w * 0.22, 52, 12, "#fff");
  write(c, say(slideTexts.copy), x + w * 0.67, y + h * 0.76 + 37, textFont(600, 30), "#20242c", "center");
};

export interface SlideLook {
  background: string;
  /** Only bright slides have their own ink; the others use white. */
  ink?: string;
  accent: string;
  /** The accent as small text, where the accent itself is too close to the background. */
  accentText?: string;
  picture: Picture;
}

export const looks: Record<ProjectId, SlideLook> = {
  tanikode: { background: "#0d1626", accent: "#39c5ee", picture: tanikode },
  fiksera: { background: "#f6e7d2", ink: "#2a1a12", accent: "#d9541e", accentText: "#b8420f", picture: fiksera },
  crewup: { background: "#4a22b8", accent: "#ffc36b", picture: crewup },
  robot: { background: "#173f8f", accent: "#ff8a3c", accentText: "#ff9a55", picture: robot },
  hoparlor: { background: "#d8dcdf", ink: "#15191d", accent: "#c56d10", accentText: "#8a4a06", picture: speaker },
  kutu: { background: "#06423c", accent: "#f0c26a", picture: kutu },
  turnike: { background: "#10262b", accent: "#5fe3b1", picture: turnike },
  smart: { background: "#20242c", accent: "#ff9d5c", picture: smart },
};
