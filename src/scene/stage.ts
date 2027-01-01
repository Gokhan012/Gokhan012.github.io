import {
  DirectionalLight,
  Group,
  Material,
  Mesh,
  Scene,
  ShaderMaterial,
  sRGBEncoding,
  Texture,
  WebGLRenderTarget,
  type BufferGeometry,
  type WebGLRenderer,
} from "three";

import { FrameTime } from "./frame-time";
import { Aim } from "./aim";
import type { SceneAssets } from "./assets";
import { CloseUp } from "./close-up";
import type { BoardAction, CloseView, FetchItem, Motion, SceneOptions, Stop } from "./contract";
import type { Say } from "./drawing";
import { Floor } from "./floor";
import { Labels } from "./labels";
import { LaptopScreen, type QuestionDemo } from "./laptop/screen";
import { SpeakerScreen } from "./laptop/speaker";
import { Lights } from "./lights";
import { PI } from "./math";
import { buildBoard } from "./models/board";
import { buildLaptop } from "./models/laptop";
import { buildPhone } from "./models/phone";
import type { PhoneScreen } from "./phone/screen";
import { buildRobot } from "./models/robot";
import { PASSES, Picture } from "./picture";
import { listen } from "./pointer";
import { preparePrograms } from "./programs";
import { Quality } from "./quality";
import { createRenderer, grainTexture, LIVE, setExposure, studioLight } from "./renderer";
import { CameraRig } from "./rig";
import { ViewFan } from "./robot/view-fan";
import { Room } from "./room";
import { assemble } from "./transitions/assemble";
import { clearTable } from "./transitions/clear-table";
import { dock } from "./transitions/dock";
import { driveOff } from "./transitions/drive-off";
import { Turntable } from "./turntable";
import { isForward, transitionOf, viewAt } from "./views";
import type { Model } from "./parts";
import { World } from "./world";
import { slides } from "../content/laptop-slides";

const TOUCH_MS = 380;
/** The machines are prepared one after the other, so the opening never stutters. */
const WARM_UP_MS = 260;

/** The running 3D scene: it owns everything and draws only when something has changed. */
export class Stage {
  readonly closeUp: CloseUp;
  readonly world: World;
  readonly laptop: LaptopScreen;
  readonly table: Turntable;
  readonly picture: Picture;
  private readonly options: SceneOptions;
  private readonly phone: PhoneScreen;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly model = new Group();
  private readonly rig = new CameraRig();
  private readonly room: Room;
  private readonly grain: Texture;
  private readonly studio: WebGLRenderTarget;
  private readonly lights: Lights;
  private readonly floor: Floor;
  private readonly speaker: SpeakerScreen;
  private readonly fan: ViewFan;
  private readonly labels: Labels;
  private readonly aim: Aim;
  private readonly quality = new Quality();
  private readonly stopListening: () => void;
  private motion: Motion = { from: 0, to: 0, progress: 1 };
  /** The picture is outdated. */
  private dirty = true;
  /** Machines have to be placed again. */
  private stale = true;
  /** Only a screen or a lamp has changed. */
  private live = false;
  private faceSeen = false;
  private placed = { from: -1, to: -1, progress: -1, mug: 0 };
  private faceFrame = -1;
  private readonly time = new FrameTime();
  private nextWarmUp: 1 | 2 | 3 | undefined = 1;
  /** Machines whose parts are all there. */
  private machines = 2;
  private gone = false;
  /** Programs are on their way; drawing something new would have to wait for them. */
  private preparing = 0;
  private touch: { side: -1 | 1; share: number } | undefined;
  private seen = "";
  /** Sideways way of the model when a stop is skipped. */
  private slide = 0;

  private height = 0;
  private sizeKnown = false;
  private readonly forgetSize = () => {
    this.sizeKnown = false;
  };

  constructor(options: SceneOptions, assets: SceneAssets, phone: PhoneScreen, demo: QuestionDemo, say: Say) {
    this.options = options;
    this.phone = phone;
    const { elements, events, reducedMotion, face } = options;
    const { scene, model, rig } = this;
    const renderer = (this.renderer = createRenderer(elements.canvas));
    this.studio = studioLight(renderer, assets.studio);
    scene.environment = this.studio.texture;
    scene.add(model);
    this.room = new Room(renderer, () => {
      this.dirty = true;
    });
    this.lights = new Lights(renderer, scene, rig.ground);
    scene.add(this.room.mesh);
    this.floor = new Floor(scene, model, this.room.mesh);

    this.laptop = new LaptopScreen(say, { crewUp: phone.crewUpSample, face: face.canvas }, demo, reducedMotion, {
      onProject: (slide, index) => {
        events.onProject({ title: slide.title, summary: slide.summary }, index, slides.length);
      },
      onQuestion: (question, answered) => {
        events.onQuestion(question, answered);
      },
    });
    this.speaker = new SpeakerScreen(say);
    const models = [buildBoard(), buildPhone(), buildRobot(), buildLaptop()] as const;
    const sources = { say, phone, face: face.canvas, laptop: this.laptop, speaker: this.speaker };
    this.grain = grainTexture(assets.grain);
    this.world = new World(renderer, model, models, this.grain, sources, events.onDrive);
    this.fan = new ViewFan(model);
    const { decals, lamps, pieces } = this.world;
    const flat = [decals.screen, ...lamps, decals.speakerScreen.mesh];
    for (const mesh of flat) mesh.layers.enable(LIVE);
    for (const piece of pieces[0]) if (piece.led !== undefined) piece.mesh.layers.enable(LIVE);
    this.picture = new Picture({ renderer, scene, rig, lights: this.lights, floor: this.floor, lamps, flat });

    this.table = new Turntable(reducedMotion);
    this.closeUp = new CloseUp(rig, this.table, reducedMotion, {
      phoneOpen: () => phone.open,
      closePhone: () => {
        phone.showHome();
      },
      onChange: (view, open) => {
        this.closeViewChanged(view, open);
      },
    });
    this.labels = new Labels(
      elements,
      models.map((machine) => machine.labels),
      say,
    );
    this.aim = new Aim(rig, model, models[0]);
    this.stopListening = listen(elements.pad, this.table, {
      width: () => rig.width,
      locked: () => this.closeUp.view !== null && this.closeUp.view !== "drive",
      keysTurn: () => this.closeUp.view === null,
      onTurn: () => {
        this.dirty = true;
      },
      onTap: (event) => {
        this.tap(event);
      },
      cursor: (event) => this.cursor(event),
    });
    addEventListener("resize", this.forgetSize);
    decals.redraw();
    if (options.night) this.setNight(true);
  }

  /** The robot, then the laptop: their parts arrive after the board is shown. */
  async add(stop: 2 | 3, model: Model) {
    this.world.add(stop, model, this.model, this.grain);
    this.stale = true;
    await this.prepare();
    this.machines = stop + 1;
    this.stale = true;
  }

  /** Gets the programs of the graphics card ready while the page goes on. */
  async prepare() {
    this.preparing++;
    this.lights.use();
    await preparePrograms(this.renderer, this.scene, this.rig.camera, () => this.gone);
    this.preparing--;
  }

  /** Something runs that autoplay must not interrupt. */
  get busy() {
    const { closeUp, table, world } = this;
    return table.moving || closeUp.view !== null || world.drive.working || !closeUp.away || table.busy;
  }

  wake() {
    this.dirty = true;
  }

  setNight(night: boolean) {
    this.lights.setNight(night);
    this.room.setNight(night);
    setExposure(this.renderer, night);
    this.world.decals.setNight(night);
    this.stale = true;
  }

  /** Draws every text again, in the language `say` uses now. */
  relabel() {
    this.labels.forget();
    this.world.decals.redraw();
    this.stale = true;
  }

  board(action: BoardAction, locked?: boolean) {
    this.options.events.onBoard(action, this.world.lights.start(action, locked));
  }

  welcome() {
    this.world.lights.start("program");
  }

  fetch(item?: FetchItem) {
    if (this.closeUp.current === "drive") this.world.drive.fetch(item);
  }

  /** Next or previous project on the laptop. */
  step(side: 1 | -1) {
    this.laptop.step(side);
    this.touch = { side, share: 0 };
    this.showLive();
  }

  ask(question: number) {
    if (this.motion.to !== 3 || this.table.moving) return;
    this.laptop.ask(question);
    this.closeUp.open("laptop");
    this.dirty = true;
  }

  /** Redraws only the screens and lamps if the finished picture can stay. */
  private showLive() {
    if (this.picture.canRefine && this.picture.started && !this.table.moving && !this.table.held) this.live = true;
    else this.dirty = true;
  }

  private closeViewChanged(view: Exclude<CloseView, "phone">, open: boolean) {
    const { drive } = this.world;
    if (view === "laptop") this.laptop.setClose(open);
    if (view === "speaker") this.speaker.play(open);
    if (view === "drive") {
      if (open) drive.takeOver();
      else if (this.motion.to === 2) drive.goHome();
      else drive.releaseKeys();
    }
    this.options.events.onCloseView(view, open);
    this.dirty = true;
  }

  private tap(event: PointerEvent) {
    const { aim, closeUp, phone } = this;
    const { to } = this.motion;
    const { current } = closeUp;
    if (current === "drive" || this.table.moving) return;
    if (current === "speaker") {
      if (aim.onSpeaker(event)) {
        this.speaker.play(!this.speaker.playing);
        this.dirty = true;
      } else closeUp.close();
      return;
    }
    if (to === 0) {
      const action = aim.boardPart(event);
      if (action) this.board(action);
      return;
    }
    const spot = aim.onScreen(event, this.world.glass);
    if (to === 1) {
      if (spot) phone.tap(spot.y * 640, (1 - spot.x) * 1430);
      else if (phone.open) phone.showHome();
    } else if (to === 2) {
      if (!spot) closeUp.close();
      else if (current === "face") this.options.events.onFaceTap();
      else closeUp.open("face");
    } else this.tapLaptop(event, spot);
  }

  private tapLaptop(event: PointerEvent, spot: { x: number } | undefined) {
    const { aim, closeUp } = this;
    const close = closeUp.current === "laptop";
    if (!close && aim.onSpeaker(event)) {
      closeUp.open("speaker");
      return;
    }
    const side = aim.palmRest(event);
    if (side) this.step(side);
    else if (!spot) closeUp.close();
    else if (!close) closeUp.open("laptop");
    else if (!this.laptop.asking) this.step(spot.x > 0.5 ? 1 : -1);
  }

  private cursor(event: PointerEvent) {
    const { aim, phone } = this;
    const { to } = this.motion;
    if (!this.table.moving) {
      if (to === 0 && aim.boardPart(event)) return "pointer";
      if (to === 3 && (aim.palmRest(event) || aim.onSpeaker(event))) return "pointer";
      const spot = to > 0 ? aim.onScreen(event, this.world.glass) : undefined;
      if (spot && (to > 1 || phone.canTap(spot.y * 640, (1 - spot.x) * 1430))) return "pointer";
    }
    return phone.open ? "default" : "";
  }

  private resize() {
    if (!this.sizeKnown) {
      // Reading the size makes the browser lay out the page, so it is not done in every frame.
      this.height = this.options.elements.canvas.clientHeight || innerHeight;
      this.sizeKnown = true;
    }
    const { height } = this;
    if (innerWidth === this.rig.width && height === this.rig.height) return;
    this.rig.resize(innerWidth, height);
    this.renderer.setPixelRatio(this.rig.ratio);
    this.renderer.setSize(innerWidth, height, false);
    this.room.load(this.rig.wide);
    this.dirty = true;
  }

  /** One frame. It costs almost nothing while nothing changes. */
  render(motion: Motion, now: number) {
    this.motion = motion;
    const { from, to, progress } = motion;
    const arrived = progress >= 1 || from === to;
    this.resize();
    const elapsed = this.time.next(now);
    if (this.laptop.tick(elapsed)) this.showLive();
    if (this.closeUp.tick(elapsed, to)) this.dirty = true;
    if ((to === 1 || (from === 1 && !arrived)) && this.phone.tick(elapsed)) {
      this.world.decals.refresh("phone");
      this.showLive();
    }
    this.fadeTouch(elapsed);
    if (
      this.nextWarmUp &&
      this.preparing === 0 &&
      this.nextWarmUp < this.machines &&
      from === to &&
      now > this.nextWarmUp * WARM_UP_MS
    )
      this.warmUp(this.nextWarmUp);
    if (this.table.tick(motion, now)) this.dirty = true;
    this.moveMachines(motion, arrived, elapsed);
    this.placeMachines(motion);
    if ((to === 2 || (from === 2 && !arrived)) && this.faceFrame !== this.options.face.frame) {
      this.faceFrame = this.options.face.frame;
      this.world.decals.refresh("robot");
      this.faceSeen = true;
      this.showLive();
    }
    if (this.dirty) this.draw(motion, now);
    else this.improve();
    this.live = false;
  }

  private moveMachines({ from, to, progress }: Motion, arrived: boolean, elapsed: number) {
    const { drive, lights } = this.world;
    if ((drive.moved || drive.working) && to !== 2 && (from !== 2 || progress >= 1)) {
      drive.reset();
      this.stale = true;
    }
    if (!arrived) return;
    if (to === 2 && (this.closeUp.current === "drive" || drive.working) && drive.tick(elapsed)) this.stale = true;
    if (to === 0 && lights.tick(elapsed)) this.showLive();
    if (to === 3 && this.speaker.tick(elapsed)) this.showLive();
  }

  private placeMachines({ from, to, progress }: Motion) {
    const { placed, world, rig } = this;
    const mug = rig.zoom.view === "speaker" ? rig.zoom.share : 0;
    const same = placed.from === from && placed.to === to && placed.progress === progress && placed.mug === mug;
    if (same && !this.stale) return;
    this.stale = false;
    this.dirty = true;
    Object.assign(placed, { from, to, progress, mug });
    this.slide = 0;
    const kind = transitionOf(from, to);
    if (progress <= 0 || progress >= 1 || from === to) {
      world.rest(progress <= 0 ? from : to, mug);
      return;
    }
    const q = isForward(from, to) ? progress : 1 - progress;
    if (kind === "assemble") assemble(world, q, rig.wide);
    else if (kind === "dock") dock(world, q);
    else if (kind === "drive-off") driveOff(world, q);
    else if (kind === "clear-table") clearTable(world, q);
    else {
      // A stop is skipped: one machine leaves the picture on the side, the other comes in.
      const leaving = progress < 0.5;
      const stop = leaving ? from : to;
      const side = rig.wide ? 1 : -1;
      const share = leaving ? side * Math.pow(progress * 2, 2) : Math.pow(2 - progress * 2, 2.4);
      this.slide = share * viewAt(stop).width * (rig.wide ? 4.6 : 2.7);
      world.rest(stop);
    }
  }

  /** The touched half of the touchpad lights up for a moment. */
  private fadeTouch(elapsed: number) {
    const { touch } = this;
    if (!touch) return;
    touch.share = Math.min(1, touch.share + elapsed / TOUCH_MS);
    for (const [i, { mesh }] of this.world.decals.touches.entries()) {
      const lit = (i ? 1 : -1) === touch.side ? 0.55 * Math.sin(PI * Math.sqrt(touch.share)) : 0;
      mesh.material.opacity = lit;
      mesh.visible = lit > 0.01;
    }
    this.showLive();
    if (touch.share >= 1) this.touch = undefined;
  }

  /** Nothing moved: refine the picture, or only draw a screen again. */
  private improve() {
    const { picture, quality, table } = this;
    quality.rest();
    if (this.live) picture.showLive();
    const free = !table.moving && !table.held;
    if (quality.tooSlow && free) {
      quality.mirrorGone();
      this.floor.mirroring = false;
      return;
    }
    if (picture.canRefine && picture.passes < PASSES && free) picture.refine(this.faceSeen);
    else if (this.live && picture.started) picture.present(this.faceSeen);
  }

  /** For measurements: the moving picture of this moment, and what it would become if everything stopped here. */
  drawStill(settled: boolean, shadows: boolean, detail?: number) {
    this.quality.fixed = detail;
    this.lights.setOff(!shadows);
    this.draw(this.motion, 0);
    if (settled) while (this.picture.passes < PASSES) this.picture.refine(this.faceSeen);
    this.lights.setOff(false);
    this.quality.fixed = undefined;
  }

  /** For tests: moving pictures get the shadows of `legacy/`, so everything else in them can be compared. */
  plainShadows(plain: boolean, wide = false) {
    this.lights.plain = plain;
    this.lights.wide = wide || !plain;
    this.dirty = true;
  }

  private draw(motion: Motion, now: number) {
    const { floor, lights, model, picture, quality, renderer, rig, table } = this;
    const { from, to, progress } = motion;
    this.dirty = false;
    picture.restart();
    this.faceSeen = to === 2;
    if (table.moving) picture.forgetRefined();
    quality.frame(now, rig.ratio, floor.mirroring);
    picture.resolution = quality.resolution;
    rig.aim(motion);
    this.showView(to);

    // The model turns around the point the camera looks at.
    const { x, z } = rig.focus;
    const cos = Math.cos(table.angle);
    const sin = Math.sin(table.angle);
    model.rotation.y = table.angle;
    model.position.set(x - x * cos - z * sin, 0, z + x * sin - z * cos);
    if (this.slide) {
      const { yaw } = viewAt(progress < 0.5 ? from : to);
      model.position.x += Math.cos(yaw) * this.slide;
      model.position.z -= Math.sin(yaw) * this.slide;
    }
    model.updateMatrixWorld(true);

    lights.aim(rig.size, from, to, rig.share);
    floor.place(rig, from, to);
    this.room.update(motion, rig);
    lights.quick(this.scene, quality.detail);
    floor.reflect(renderer, this.scene, rig, table.moving);
    const resting = picture.canRefine && !table.moving && !this.closeUp.zooming && !table.held && !table.turning;
    floor.setShadow(lights.plain);
    picture.drawQuick(resting);
    floor.setShadow(false);
    if (resting && picture.started) picture.present(this.faceSeen);
    lights.sharp();
    this.labels.update(to, model, rig, !table.moving && this.closeUp.away, table.turned);
  }

  /** While the visitor drives: the field of view on the floor and what the robot sees in it. */
  private showView(to: Stop) {
    const { rig, table, world } = this;
    const opacity = rig.zoom.view === "drive" && to === 2 && !table.moving ? rig.zoom.share : 0;
    const found = opacity > 0.01 ? world.drive.look() : undefined;
    this.fan.show(world.drive.place, opacity, found !== undefined);
    const open = opacity > 0.5;
    const seen = `${found?.item ?? ""}${found?.distanceCm ?? 0}${String(open)}`;
    if (seen === this.seen) return;
    this.seen = seen;
    this.options.events.onDrive({ type: "sees", ...(open ? found : undefined) });
  }

  /** Draws a machine once, very small and unseen, so its materials are ready before the first transition. */
  private warmUp(stop: 1 | 2 | 3) {
    if (this.table.moving) return;
    this.nextWarmUp = stop === 3 ? undefined : stop === 1 ? 2 : 3;
    const { renderer, rig, world } = this;
    if (stop === 1) world.showEverything();
    else world.rest(stop);
    const target = new WebGLRenderTarget(32, 32, { encoding: sRGBEncoding });
    const height = viewAt(stop).y;
    this.model.updateMatrixWorld(true);
    const { camera } = rig;
    camera.position.set(0, height * 1.4, 2200);
    camera.near = 10;
    camera.far = 6000;
    camera.lookAt(0, height, 0);
    camera.updateProjectionMatrix();
    this.lights.updateShadows();
    renderer.setRenderTarget(target);
    renderer.render(this.scene, camera);
    renderer.setRenderTarget(null);
    target.dispose();
    if (stop === 3) for (const { mesh } of world.decals.touches) mesh.material.opacity = 0;
    this.stale = true;
  }

  /** `pageGone`: the whole page is being left, not only this part of it. */
  dispose(pageGone = false) {
    this.gone = true;
    removeEventListener("resize", this.forgetSize);
    this.stopListening();
    this.labels.dispose();
    this.speaker.dispose();
    this.picture.dispose();
    this.floor.dispose();
    this.lights.dispose();
    this.room.dispose();
    this.studio.dispose();
    this.grain.dispose();
    this.world.decals.dispose();
    this.scene.traverse((object) => {
      if (object instanceof DirectionalLight) {
        for (const target of [object.shadow.map, object.shadow.mapPass])
          (target as WebGLRenderTarget | null)?.dispose();
      }
      if (!(object instanceof Mesh)) return;
      const { geometry, material } = object as Mesh<BufferGeometry, Material | Material[]>;
      geometry.dispose();
      for (const item of Array.isArray(material) ? material : [material]) {
        for (const value of Object.values(item)) if (value instanceof Texture) value.dispose();
        if (item instanceof ShaderMaterial) {
          for (const { value } of Object.values(item.uniforms)) if (value instanceof Texture) value.dispose();
        }
        item.dispose();
      }
    });
    this.renderer.dispose();
    // Browsers allow only a few 3D pictures at a time; do not wait until this one is cleaned up. When the page goes, its
    // context goes too, and forcing it costs Safari's engine some 45 MB each time.
    if (pageGone) this.renderer.getContext().flush();
    else this.renderer.forceContextLoss();
    // The canvas keeps its own picture even then; one pixel is the least it can hold.
    const { domElement } = this.renderer;
    domElement.width = domElement.height = 1;
  }
}
