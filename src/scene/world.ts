import { Matrix4, type Group, type Mesh, type Texture, type WebGLRenderer } from "three";

import { BoardLights } from "./board-lights";
import { pullCables } from "./cables";
import type { SceneEvents, Stop } from "./contract";
import { Decals, type Fixed } from "./decals";
import type { Say } from "./drawing";
import type { LaptopScreen } from "./laptop/screen";
import type { SpeakerScreen } from "./laptop/speaker";
import { HINGE } from "./models/laptop";
import type { Model, Plate } from "./parts";
import { buildPieces, poseOf, put, type Piece } from "./pieces";
import { cover, LivePlate } from "./plates";
import { RobotDrive } from "./robot/drive";

/** The desk things and the items on the floor slide away in this direction, to the right of the picture. */
export const ASIDE = { x: Math.cos(0.5), z: -Math.sin(0.5) };

/** How far the lid of the laptop turns when it closes. */
const LID_TURN = 1.87;

export interface Sources {
  say: Say;
  phone: { canvas: HTMLCanvasElement; redraw(): void };
  face: HTMLCanvasElement;
  laptop: LaptopScreen;
  speaker: SpeakerScreen;
}

export interface LaptopPose {
  /** Way towards the visitor, off the table. */
  forward: number;
  /** 1 open, 0 closed. */
  open: number;
  /** Way of speaker and mug to the side. */
  aside: number;
  /** Coloured light under the keys. */
  lit: number;
}

const OPEN_LAPTOP: LaptopPose = { forward: 0, open: 1, aside: 0, lit: 1 };

type Four<T> = readonly [T, T, T, T];

/** All four machines, their two shared plates and their prints. Transitions and resting states place them. */
export class World {
  readonly pieces: Four<Piece[]>;
  readonly models: Four<Model>;
  readonly body: LivePlate;
  readonly glass: LivePlate;
  readonly decals: Decals;
  readonly lights: BoardLights;
  readonly drive: RobotDrive;
  /** The base of the phone stand slides in, the rest of the stand grows out of it. */
  readonly standBase: Piece | undefined;
  /** Plate places in the finished machines. */
  private readonly bodyHome: Four<Matrix4>;
  private readonly glassHome: Four<Matrix4>;
  private readonly place = new Matrix4();
  private readonly step = new Matrix4();
  private readonly still = new Matrix4();
  private readonly side = new Matrix4();

  constructor(
    renderer: WebGLRenderer,
    group: Group,
    models: Four<Model>,
    grain: Texture,
    sources: Sources,
    onDrive: SceneEvents["onDrive"],
  ) {
    this.models = models;
    const build = (stop: Stop) => buildPieces(models[stop], stop, group, grain);
    this.pieces = [build(0), build(1), build(2), build(3)];
    this.standBase = this.pieces[1].find((piece) => piece.fixture === "stand");
    this.body = new LivePlate(group, models[0].frame.size);
    this.glass = new LivePlate(group, models[0].glass.size);
    const homes = (plate: "frame" | "glass"): Four<Matrix4> => [
      poseOf(models[0][plate]),
      poseOf(models[1][plate]),
      poseOf(models[2][plate]),
      poseOf(models[3][plate]),
    ];
    this.bodyHome = homes("frame");
    this.glassHome = homes("glass");
    const lamps = this.pieces[0].filter((piece) => piece.led !== undefined);
    lamps.sort((a, b) => (a.led ?? 0) - (b.led ?? 0));
    this.decals = new Decals(renderer, group, sources, lamps);
    this.lights = new BoardLights(lamps, this.decals, this.body);
    this.drive = new RobotDrive(onDrive);
  }

  /** Adds the parts of a machine that were not there at the start. */
  add(stop: Stop, model: Model, group: Group, grain: Texture) {
    this.pieces[stop].push(...buildPieces(model, stop, group, grain));
  }

  /** Things that light up by themselves and are drawn over a finished picture. */
  get lamps(): Mesh[] {
    return [...this.decals.halos, ...this.decals.touches.map(({ mesh }) => mesh)];
  }

  hideAll() {
    for (const pieces of this.pieces) for (const { mesh } of pieces) mesh.visible = false;
    this.decals.hide();
    this.lights.show(false);
    this.body.mesh.visible = this.glass.mesh.visible = true;
  }

  /** Shows a machine as it stands, with everything the visitor has changed. */
  rest(stop: Stop, mugAside = 0) {
    this.hideAll();
    const { decals, body, glass } = this;
    if (stop === 3) {
      this.layLaptop(OPEN_LAPTOP);
      for (const touch of decals.touches) {
        touch.mesh.visible = touch.mesh.material.opacity > 0.01;
        touch.mesh.matrix.copy(touch.home);
      }
      if (mugAside > 0) {
        this.place.makeTranslation(190 * mugAside, 0, 85 * mugAside);
        for (const piece of this.pieces[3]) if (piece.unit === "mug") put(piece, this.place);
      }
      decals.showScreen("laptop", 1, glass);
      return;
    }
    if (stop === 2) this.placeRobot();
    else {
      this.still.identity();
      for (const piece of this.pieces[stop]) {
        if (piece.assembly || piece.stowaway) continue;
        if (piece.fixture === "cable") piece.mesh.geometry.setDrawRange(0, Infinity);
        put(piece, this.still);
      }
      this.setPlates(stop, this.still);
    }
    if (stop === 0) {
      cover(decals.boardFront, body, 1, 1);
      cover(decals.chip, glass, 1, 0.97);
      cover(decals.boardBack, body, 1, 1, 1.04);
      this.lights.show(true);
      return;
    }
    if (stop === 1) cover(decals.phoneBack, body, 1, 0.96, 1.08);
    decals.showScreen(stop === 1 ? "phone" : "robot", 1, glass);
  }

  /** The robot where the visitor has driven it. */
  private placeRobot() {
    const { drive, place, still } = this;
    if (drive.moved) still.copy(drive.place);
    else still.identity();
    for (const piece of this.pieces[2]) {
      if (piece.stowaway) continue;
      if (piece.group && drive.moved) put(piece, place.multiplyMatrices(still, drive.joints[piece.group]));
      else put(piece, still);
    }
    this.setPlates(2, still);
  }

  setPlates(stop: Stop, move: Matrix4) {
    const { frame, glass } = this.models[stop];
    this.setPlate(this.body, frame, this.bodyHome[stop], move);
    this.setPlate(this.glass, glass, this.glassHome[stop], move);
  }

  private setPlate(live: LivePlate, plate: Plate, home: Matrix4, move: Matrix4) {
    live.set(this.step.multiplyMatrices(move, home), plate.size, 0, plate.surface);
  }

  private showFixed({ mesh, home, opacity }: Fixed, move: Matrix4, lit = 1) {
    mesh.visible = lit > 0.01;
    mesh.material.opacity = opacity * lit;
    mesh.matrix.multiplyMatrices(move, home);
  }

  layLaptop({ forward, open, aside, lit }: LaptopPose) {
    const { place, side, step, still, decals } = this;
    place.makeTranslation(0, 0, forward);
    side.makeTranslation(ASIDE.x * aside, 0, ASIDE.z * aside);
    // The lid turns around its hinge and sinks onto the keyboard.
    const shut = 1 - open;
    still
      .makeRotationX(LID_TURN * shut)
      .premultiply(step.makeTranslation(0, HINGE.y + 4.6 * shut, HINGE.z))
      .multiply(step.makeTranslation(0, -HINGE.y, -HINGE.z))
      .premultiply(place);
    for (const piece of this.pieces[3]) {
      put(piece, piece.unit === "lid" ? still : piece.unit ? side : place);
    }
    this.setPlates(3, still);
    cover(decals.laptopLid, this.body, 1, 0.98, 1.03);
    this.showFixed(decals.touchpad, place);
    this.showFixed(decals.keyboard, place);
    for (const light of decals.rainbow) this.showFixed(light, place, lit);
    this.showFixed(decals.speakerScreen, side);
  }

  /** Pulls the cables of the board out along their own way: 0 plugged in, 1 gone. */
  pullCables(share: number) {
    pullCables(this.pieces[0], share);
  }

  /** Before the first transition: every material has to be known to the graphics card. */
  showEverything() {
    this.rest(1);
    const { battery, leavingFace } = this.decals;
    this.still.identity();
    for (const stop of [0, 1, 2] as const) {
      for (const piece of this.pieces[stop]) if (piece.assembly || piece.stowaway) put(piece, this.still);
    }
    for (const print of [battery, leavingFace]) {
      print.visible = true;
      print.matrix.copy(this.bodyHome[1]);
    }
  }
}
