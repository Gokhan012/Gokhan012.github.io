import type { PhoneAppId } from "../contract";
import { contextOf, createCanvas, type Draw } from "../drawing";
import { smooth } from "../math";
import { drawIcon } from "./icons";
import { drawAbout, drawCrewUpSample, drawHome, drawIntro, HEIGHT, looks, spots, timeNow, WIDTH } from "./pages";
import type { PageSources } from "./pages";

const CHANGE_MS = 420;
const CORNER = 50;

export type PhonePage = "home" | "intro" | "about";
type Spot = (typeof spots)[number];

interface Change {
  share: number;
  back: boolean;
  /** The icon the page grows out of; without it the pages slide. */
  spot: Spot | undefined;
}

const inside = (x: number, y: number, left: number, top: number, width: number, height: number) =>
  x >= left && x <= left + width && y >= top && y <= top + height;

/** The phone's screen: a home screen and two pages for each app. */
export class PhoneScreen {
  /** Lies on its side, as the phone's texture needs it. */
  readonly canvas = createCanvas(HEIGHT, WIDTH);
  readonly crewUpSample = createCanvas(WIDTH, HEIGHT);
  private readonly current = createCanvas(WIDTH, HEIGHT);
  private readonly before = createCanvas(WIDTH, HEIGHT);
  private readonly sources: PageSources;
  private readonly calm: boolean;
  private readonly onChange: (app: PhoneAppId | null, page: PhonePage) => void;
  private page: PhonePage = "home";
  private app: PhoneAppId | null = null;
  private change: Change | undefined;
  private changed = true;
  private shownTime = "";

  constructor(sources: PageSources, calm: boolean, onChange: (app: PhoneAppId | null, page: PhonePage) => void) {
    this.sources = sources;
    this.calm = calm;
    this.onChange = onChange;
  }

  get open() {
    return this.app !== null;
  }

  /** Draws everything again, for example in another language. */
  redraw() {
    drawCrewUpSample(contextOf(this.crewUpSample), this.sources.say);
    this.paint();
    this.show();
  }

  showHome() {
    this.go("home", null);
  }

  showApp(app: PhoneAppId) {
    this.go("intro", app);
  }

  /** Something on the screen can be tapped here. */
  canTap(x: number, y: number) {
    return this.change !== undefined || this.actionAt(x, y) !== undefined;
  }

  tap(x: number, y: number) {
    if (!this.change) this.actionAt(x, y)?.();
  }

  /** Returns true when the picture has changed. */
  tick(elapsed: number): boolean {
    if (this.change) {
      this.change.share = Math.min(1, this.change.share + elapsed / CHANGE_MS);
      if (this.change.share >= 1) this.change = undefined;
      this.show();
    } else if (this.page === "home") {
      const time = timeNow();
      if (time !== this.shownTime) {
        this.shownTime = time;
        this.paint();
        this.show();
      }
    }
    const { changed } = this;
    this.changed = false;
    return changed;
  }

  private actionAt(x: number, y: number): (() => void) | undefined {
    const { app, page } = this;
    if (!app) {
      const spot = spots.find((q) => inside(x, y, q.x - 28, q.y - 24, q.size + 56, q.size + 100));
      return (
        spot &&
        (() => {
          this.showApp(spot.id);
        })
      );
    }
    if (y > 1366)
      return () => {
        this.showHome();
      };
    if (inside(x, y, 0, 60, 160, 140))
      return () => {
        if (page === "about") this.showApp(app);
        else this.showHome();
      };
    if (page === "intro" && inside(x, y, 30, 1220, 580, 150))
      return () => {
        this.go("about", app);
      };
    return undefined;
  }

  private go(page: PhonePage, app: PhoneAppId | null) {
    if (page === this.page && app === this.app) return;
    const was = { page: this.page, app: this.app };
    contextOf(this.before).drawImage(this.current, 0, 0);
    this.page = page;
    this.app = app;
    this.paint();
    const fromHome = page === "home" || was.page === "home";
    this.change = this.calm
      ? undefined
      : {
          share: 0,
          back: page === "home" || (page === "intro" && was.page === "about"),
          spot: fromHome ? spots.find(({ id }) => id === (app ?? was.app)) : undefined,
        };
    this.show();
    this.onChange(app, page);
  }

  private paint() {
    const c = contextOf(this.current);
    if (!this.app) drawHome(c, this.sources);
    else if (this.page === "intro") drawIntro(c, this.app, this.sources);
    else drawAbout(c, this.app, this.sources);
  }

  /** Turns the upright page onto the lying canvas. */
  private show() {
    const c = contextOf(this.canvas);
    c.clearRect(0, 0, HEIGHT, WIDTH);
    c.save();
    c.beginPath();
    c.roundRect(0, 0, HEIGHT, WIDTH, CORNER);
    c.clip();
    c.setTransform(0, 1, -1, 0, HEIGHT, 0);
    if (this.change) this.showChange(c, this.change);
    else c.drawImage(this.current, 0, 0);
    c.restore();
    this.changed = true;
  }

  private showChange(c: Draw, { share, back, spot }: Change) {
    const { before, current } = this;
    const t = smooth(share);
    if (!spot) {
      const side = back ? -1 : 1;
      const x = side * WIDTH * (1 - t);
      c.drawImage(before, x - side * WIDTH, 0);
      c.drawImage(current, x, 0);
      return;
    }
    const open = back ? 1 - t : t;
    const x = spot.x * (1 - open);
    const y = spot.y * (1 - open);
    const width = spot.size + (WIDTH - spot.size) * open;
    const height = spot.size + (HEIGHT - spot.size) * open;
    const corner = spot.size * 0.24;
    c.drawImage(back ? current : before, 0, 0);
    c.save();
    c.beginPath();
    c.roundRect(x, y, width, height, corner + (CORNER - corner) * open);
    c.clip();
    c.drawImage(back ? before : current, 0, 0, WIDTH, HEIGHT, x, y, width, (width * HEIGHT) / WIDTH);
    if (open < 0.6) {
      c.globalAlpha = 1 - open / 0.6;
      c.translate(x, y);
      drawIcon(c, spot.id, width, this.sources.crewUpLogo);
      if (height > width) {
        c.fillStyle = looks[spot.id].top[1];
        c.fillRect(0, width, width, height - width);
      }
    }
    c.restore();
  }
}
