import { slides, type Slide } from "../../content/laptop-slides";
import { contextOf, createCanvas, textureOf, type Draw, type Say } from "../drawing";
import { ease } from "../math";
import { drawPage, SCREEN } from "./page";
import type { PictureSources } from "./pictures";

const SLIDE_MS = 420;
const REDRAW_MS = 40;

/** The sample question that is answered step by step on the screen. */
export interface QuestionDemo {
  draw(c: Draw, question: number, time: number): void;
  duration(question: number): number;
}

interface Events {
  onProject(slide: Slide, index: number): void;
  /** -1 when the question is closed. */
  onQuestion(question: number, answered: boolean): void;
}

/** The picture on the laptop screen and everything that changes it. */
export class LaptopScreen {
  readonly canvas = createCanvas(SCREEN.width, SCREEN.height);
  readonly texture = textureOf(this.canvas);
  index = 0;
  private readonly say: Say;
  private readonly sources: PictureSources;
  private readonly demo: QuestionDemo;
  private readonly events: Events;
  private readonly calm: boolean;
  private before = createCanvas(SCREEN.width, SCREEN.height);
  private after = createCanvas(SCREEN.width, SCREEN.height);
  /** Direction 0 fades. */
  private change: { direction: -1 | 0 | 1; share: number } | undefined;
  private close = false;
  private question = -1;
  private time = 0;
  private sinceDrawn = 0;

  constructor(say: Say, sources: PictureSources, demo: QuestionDemo, calm: boolean, events: Events) {
    this.say = say;
    this.sources = sources;
    this.demo = demo;
    this.calm = calm;
    this.events = events;
  }

  get asking() {
    return this.question >= 0;
  }

  get slide(): Slide {
    const slide = slides[this.index];
    if (!slide) throw new Error(`There is no slide ${this.index}`);
    return slide;
  }

  private drawOn(canvas: HTMLCanvasElement, index = this.index) {
    const question = this.question;
    const asked = this.close && question >= 0 && slides[index]?.id === "tanikode";
    const mode = asked
      ? (c: Draw) => {
          this.demo.draw(c, question, this.time);
        }
      : this.close
        ? "details"
        : "slide";
    drawPage(canvas, index, mode, this.say, this.sources);
  }

  redraw() {
    this.drawOn(this.before);
    contextOf(this.canvas).drawImage(this.before, 0, 0);
    this.texture.needsUpdate = true;
  }

  private stopAsking() {
    if (this.question < 0) return;
    this.question = -1;
    this.events.onQuestion(-1, false);
  }

  private tellProject() {
    this.events.onProject(this.slide, this.index);
  }

  step(direction: 1 | -1) {
    this.stopAsking();
    const next = (this.index + direction + slides.length) % slides.length;
    this.drawOn(this.before);
    this.drawOn(this.after, next);
    this.index = next;
    this.change = { direction, share: 0 };
    this.tellProject();
  }

  /** Fades between the slide and its details. */
  setClose(close: boolean) {
    if (close === this.close) return;
    if (close) {
      this.drawOn(this.before);
      this.close = true;
      this.drawOn(this.after);
    } else {
      this.drawOn(this.before);
      this.close = false;
      this.stopAsking();
      this.drawOn(this.after);
    }
    this.change = { direction: 0, share: 0 };
  }

  /** Shows the answer to a sample question; opens the close view if needed. */
  ask(question: number) {
    const index = slides.findIndex((slide) => slide.id === "tanikode");
    if (index < 0) return;
    this.change = undefined;
    if (this.close) this.drawOn(this.before);
    this.index = index;
    this.question = question;
    this.time = this.calm ? this.demo.duration(question) : 0;
    this.tellProject();
    if (this.close) {
      this.drawOn(this.after);
      this.change = { direction: 0, share: 0 };
    } else this.setClose(true);
    this.events.onQuestion(question, false);
    if (this.calm) this.events.onQuestion(question, true);
  }

  /** Returns true when the picture changed. */
  tick(elapsed: number): boolean {
    const slid = this.slideOn(elapsed);
    return this.answerOn(elapsed) || slid;
  }

  private slideOn(elapsed: number) {
    const { change } = this;
    if (!change) return false;
    change.share = Math.min(1, change.share + elapsed / SLIDE_MS);
    const share = this.calm ? 1 : ease(change.share);
    const c = contextOf(this.canvas);
    if (change.direction === 0) {
      c.drawImage(this.before, 0, 0);
      c.globalAlpha = share;
      c.drawImage(this.after, 0, 0);
      c.globalAlpha = 1;
    } else {
      const x = Math.round(-change.direction * share * SCREEN.width);
      c.drawImage(this.before, x, 0);
      c.drawImage(this.after, x + change.direction * SCREEN.width, 0);
    }
    this.texture.needsUpdate = true;
    if (change.share >= 1) this.change = undefined;
    return true;
  }

  private answerOn(elapsed: number) {
    if (this.question < 0 || !this.close || this.change) return false;
    const end = this.demo.duration(this.question);
    if (this.time >= end) return false;
    this.time += elapsed;
    this.sinceDrawn += elapsed;
    if (this.sinceDrawn < REDRAW_MS && this.time < end) return false;
    this.sinceDrawn = 0;
    this.drawOn(this.canvas);
    this.texture.needsUpdate = true;
    if (this.time >= end) this.events.onQuestion(this.question, true);
    return true;
  }
}
