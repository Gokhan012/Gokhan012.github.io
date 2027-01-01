import { LOOP_SECONDS, SpeakerLoop } from "../../audio/speaker-loop";
import { prints } from "../../content/laptop-slides";
import {
  box,
  contextOf,
  createCanvas,
  dot,
  gradient,
  headFont,
  path,
  textFont,
  textureOf,
  write,
  type Say,
} from "../drawing";
import { mix } from "../math";

const BANDS = 14;
const REDRAW_MS = 66;
const COVER_BARS = [14, 40, 62, 34, 20];

/** The screen of Gökhan's speaker next to the laptop, and the tune it plays when it is touched. */
export class SpeakerScreen {
  readonly canvas = createCanvas(620, 470);
  readonly texture = textureOf(this.canvas);
  playing = false;
  private readonly say: Say;
  private readonly sound = new SpeakerLoop();
  private readonly levels = Array.from({ length: BANDS }, () => 0.1);
  private seconds = 0;
  private sinceDrawn = 0;

  constructor(say: Say) {
    this.say = say;
  }

  play(on: boolean) {
    if (on && this.playing) return;
    this.playing = on;
    if (on) this.sound.start();
    else this.sound.stop();
    this.redraw();
  }

  /** Returns true when the picture changed. */
  tick(elapsed: number): boolean {
    if (!this.playing) return false;
    this.seconds += elapsed / 1000;
    this.sinceDrawn += elapsed;
    this.sound.schedule();
    if (this.sinceDrawn <= REDRAW_MS) return false;
    this.sinceDrawn = 0;
    const bands = this.sound.bands();
    for (let i = 0; i < BANDS; i++) {
      this.levels[i] = bands
        ? mix(this.levels[i] ?? 0, (bands[i + 1] ?? 0) / 255, 0.6)
        : 0.3 + 0.3 * Math.sin(this.seconds * 6 + i);
    }
    this.redraw();
    return true;
  }

  dispose() {
    this.sound.dispose();
  }

  redraw() {
    const c = contextOf(this.canvas);
    const played = (this.seconds / LOOP_SECONDS) % 1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = gradient(c, 0, 0, 620, 470, "#141a26", "#0b0e14");
    c.fillRect(0, 0, 620, 470);
    c.translate(0, 24);

    // Cover
    const cover = c.createLinearGradient(34, 40, 214, 220);
    cover.addColorStop(0, "#ffb65c");
    cover.addColorStop(0.6, "#e8602c");
    cover.addColorStop(1, "#7a2a6a");
    box(c, 34, 40, 180, 180, 22, cover);
    c.strokeStyle = "rgba(255,255,255,.85)";
    c.lineWidth = 9;
    c.lineCap = "round";
    for (const [i, height] of COVER_BARS.entries()) {
      const h = 18 + height * (this.playing ? 0.6 + (this.levels[i * 2] ?? 0) * 0.8 : 0.7);
      path(c, [
        [76 + i * 24, 130 - h / 2],
        [76 + i * 24, 130 + h / 2],
      ]);
      c.stroke();
    }

    // Title, bands, position
    write(c, this.say(prints.song), 244, 98, headFont(700, 66), "#fff");
    write(c, this.say(prints.author), 246, 140, textFont(500, 30), "#a9b4c4");
    for (const [i, level] of this.levels.entries()) {
      const h = 6 + level * 62;
      box(c, 246 + i * 24, 222 - h, 15, h, 5, i < BANDS * played ? "#ffb65c" : "#4a5568");
    }
    box(c, 34, 262, 552, 10, 5, "#2a3342");
    box(c, 34, 262, Math.max(10, 552 * played), 10, 5, "#ffb65c");
    dot(c, 34 + 552 * played, 267, 13, "#fff");

    // Buttons
    dot(c, 310, 340, 42, "#ffb65c");
    c.fillStyle = "#14181f";
    if (this.playing) {
      c.fillRect(294, 322, 11, 36);
      c.fillRect(315, 322, 11, 36);
    } else {
      path(c, [
        [298, 320],
        [332, 340],
        [298, 360],
      ]);
      c.fill();
    }
    c.fillStyle = "#d6dde8";
    for (const side of [-1, 1]) {
      const x = 310 + side * 110;
      path(c, [
        [x - side * 14, 322],
        [x + side * 12, 340],
        [x - side * 14, 358],
      ]);
      c.fill();
      c.fillRect(x + (side > 0 ? 13 : -18), 322, 5, 36);
    }
    this.texture.needsUpdate = true;
  }
}
