import {
  AdditiveBlending,
  DoubleSide,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type CanvasTexture,
  type Group,
  type Material,
  type Texture,
  type WebGLRenderer,
} from "three";

import type { LaptopScreen } from "./laptop/screen";
import type { SpeakerScreen } from "./laptop/speaker";
import { drawnOnce, greyTextureOf, textureOf, type Say } from "./drawing";
import { rotation } from "./geometry";
import { HALF_PI } from "./math";
import { DECK, SPEAKER, TOUCHPAD } from "./models/laptop";
import type { Piece } from "./pieces";
import { cover, type LivePlate } from "./plates";
import { boardCanvas, boardMetalCanvas, chipCanvas, drawChip, drawBoardBack, drawBoardFront } from "./prints/board";
import {
  drawKeyboard,
  drawLid,
  keyboardCanvas,
  lidCanvas,
  rainbowSpot,
  rainbowStrip,
  screenMask,
  tableGlow,
  touchpadPrint,
} from "./prints/laptop";
import { batteryCanvas, drawBattery, drawPhoneBack, phoneBackCanvas } from "./prints/phone";
import { SMALL_PARTS } from "./renderer";

const QUAD = new PlaneGeometry(1, 1);
const FLAT = rotation(-HALF_PI);
const TABLE_GLOW = { day: 0.3, night: 0.62 };

type Print = Mesh<PlaneGeometry, Material>;

/** A print with a fixed place on the laptop or on the table next to it. */
export interface Fixed {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  home: Matrix4;
  opacity: number;
}

export type ScreenOf = "phone" | "robot" | "laptop";

interface Sources {
  say: Say;
  phone: { canvas: HTMLCanvasElement; redraw(): void };
  face: HTMLCanvasElement;
  laptop: LaptopScreen;
  speaker: SpeakerScreen;
}

const glowing = (map: Texture, opacity: number) =>
  new MeshBasicMaterial({
    map,
    transparent: true,
    opacity,
    toneMapped: false,
    depthWrite: false,
    side: DoubleSide,
    blending: NormalBlending,
  });

/** Everything that is drawn on a canvas and lies on a machine: prints, screens and lights. */
export class Decals {
  readonly boardFront: Print;
  readonly chip: Print;
  readonly screen: Mesh<PlaneGeometry, MeshPhysicalMaterial>;
  readonly boardBack: Print;
  readonly phoneBack: Print;
  readonly laptopLid: Print;
  readonly battery: Print;
  /** The screen of the phone in the robot's face while both drive away. */
  readonly leavingFace: Mesh<PlaneGeometry, MeshBasicMaterial>;
  readonly halos: Mesh<PlaneGeometry, MeshBasicMaterial>[];
  readonly keyboard: Fixed;
  readonly touchpad: Fixed;
  /** Left and right half of the touchpad, lit for a moment when touched. */
  readonly touches: readonly [Fixed, Fixed];
  /** Coloured light under the keys and the case. */
  readonly rainbow: Fixed[];
  readonly speakerScreen: Fixed;
  private readonly tableLight: Fixed;
  private readonly screens: Record<ScreenOf, CanvasTexture>;
  private readonly masks: Record<ScreenOf, CanvasTexture>;
  /** The canvases of the prints, with their sizes. They are empty except while the prints are drawn. */
  private readonly sheets: readonly { canvas: HTMLCanvasElement; width: number; height: number }[];
  private readonly prints: CanvasTexture[];
  private readonly drawPrints: () => void;
  private readonly renderer: WebGLRenderer;
  private readonly group: Group;

  constructor(renderer: WebGLRenderer, group: Group, sources: Sources, lights: readonly Piece[]) {
    this.renderer = renderer;
    this.group = group;
    const { say, phone, laptop, speaker } = sources;
    const front = boardCanvas();
    const metal = boardMetalCanvas();
    const back = boardCanvas();
    const phoneBack = phoneBackCanvas();
    const lid = lidCanvas();
    const keyboard = keyboardCanvas();
    const battery = batteryCanvas();
    const frontMap = textureOf(front);
    const metalMap = textureOf(metal, false);
    const backMap = textureOf(back);
    const phoneBackMap = textureOf(phoneBack);
    const lidMap = textureOf(lid);
    const keyboardMap = textureOf(keyboard);
    const phoneMask = drawnOnce(greyTextureOf(screenMask(1100, 500, 50)));
    const laptopMask = drawnOnce(greyTextureOf(screenMask(1100, 690, 14)));
    this.screens = { phone: textureOf(phone.canvas), robot: textureOf(sources.face), laptop: laptop.texture };
    this.masks = { phone: phoneMask, robot: phoneMask, laptop: laptopMask };
    const chip = chipCanvas();
    const chipMap = textureOf(chip);
    const batteryMap = textureOf(battery);
    this.prints = [
      keyboardMap,
      lidMap,
      backMap,
      phoneBackMap,
      frontMap,
      metalMap,
      this.screens.phone,
      laptop.texture,
      chipMap,
      batteryMap,
    ];
    renderer.initTexture(laptopMask);
    this.sheets = [front, metal, back, phoneBack, lid, keyboard, battery, chip].map((canvas) => {
      const { width, height } = canvas;
      return { canvas, width, height };
    });
    this.drawPrints = () => {
      drawBoardFront(front, metal, say);
      phone.redraw();
      laptop.redraw();
      drawBoardBack(back, say);
      drawChip(chip, say);
      drawPhoneBack(phoneBack, say);
      drawLid(lid, say);
      drawKeyboard(keyboard);
      speaker.redraw();
      drawBattery(battery, say);
    };

    this.boardFront = this.add(
      new MeshPhysicalMaterial({
        map: frontMap,
        bumpMap: frontMap,
        bumpScale: 0.08,
        metalnessMap: metalMap,
        roughnessMap: metalMap,
        metalness: 1,
        roughness: 1,
        transparent: true,
        envMapIntensity: 0.36,
        clearcoat: 0.07,
        clearcoatRoughness: 0.5,
      }),
    );
    this.boardFront.receiveShadow = true;
    this.chip = this.add(new MeshStandardMaterial({ map: chipMap, transparent: true, roughness: 0.7 }));
    this.screen = this.add(
      new MeshPhysicalMaterial({
        color: 0,
        emissive: 0xffffff,
        emissiveMap: this.screens.phone,
        roughness: 0.08,
        clearcoat: 0.1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 0.16,
        transparent: true,
        toneMapped: false,
        alphaMap: phoneMask,
      }),
    );
    this.boardBack = this.add(
      new MeshPhysicalMaterial({ map: backMap, roughness: 0.5, transparent: true, envMapIntensity: 0.7 }),
    );
    this.boardBack.receiveShadow = true;
    this.phoneBack = this.add(
      new MeshPhysicalMaterial({
        map: phoneBackMap,
        roughness: 0.26,
        metalness: 0.35,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
      }),
    );
    const halo = drawnOnce(textureOf(haloCanvas()));
    this.halos = lights.map((light) =>
      this.add(
        new MeshBasicMaterial({
          map: halo,
          color: light.part.surface.color,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
          opacity: 0,
        }),
        false,
      ),
    );

    const { x, z, width, depth } = TOUCHPAD;
    const touch = (side: -1 | 1) =>
      this.fix(
        new MeshBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.02, toneMapped: false }),
        new Vector3(x + (side * width) / 4, DECK + 0.62, z),
        FLAT,
        width / 2 - 3,
        depth - 4,
      );
    this.touchpad = this.fix(
      new MeshBasicMaterial({ map: drawnOnce(textureOf(touchpadPrint())), transparent: true, toneMapped: false }),
      new Vector3(x, DECK + 0.7, z),
      FLAT,
      width,
      depth,
    );
    this.touches = [touch(-1), touch(1)];
    this.keyboard = this.fix(
      new MeshBasicMaterial({ map: keyboardMap, transparent: true, toneMapped: false }),
      new Vector3(0, DECK + 2.52, -17),
      FLAT,
      312,
      112,
    );
    const lit = (canvas: HTMLCanvasElement, opacity: number, at: Vector3, turn: Quaternion, w: number, h: number) =>
      this.fix(glowing(drawnOnce(textureOf(canvas)), opacity), at, turn, w, h);
    this.tableLight = lit(tableGlow(), TABLE_GLOW.day, new Vector3(0, 0.7, 18), FLAT, 500, 384);
    this.rainbow = [
      lit(rainbowStrip(256, 8, 46), 0.5, new Vector3(0, DECK + 0.52, -17), FLAT, 309, 109),
      this.tableLight,
      lit(rainbowStrip(256, 4, 66), 1, new Vector3(0, 6.2, 128.35), rotation(), 326, 2.4),
      lit(rainbowSpot(0), 1, new Vector3(-175.4, 6.2, 24), rotation(0, HALF_PI), 186, 2.4),
      lit(rainbowSpot(1), 1, new Vector3(175.4, 6.2, 24), rotation(0, HALF_PI), 186, 2.4),
    ];
    for (const { mesh } of this.rainbow) mesh.layers.set(SMALL_PARTS);
    const speakerTurn = rotation(0, SPEAKER.turn);
    this.speakerScreen = this.fix(
      glowing(speaker.texture, 1),
      new Vector3(0, 49.9, 39.15).applyQuaternion(speakerTurn).add(SPEAKER.position),
      speakerTurn.clone().multiply(rotation(-0.1395)),
      70.5,
      53.5,
    );
    this.laptopLid = this.add(
      new MeshPhysicalMaterial({ map: lidMap, roughness: 0.35, metalness: 0.4, transparent: true }),
    );
    this.battery = this.add(
      new MeshStandardMaterial({ map: batteryMap, transparent: true, roughness: 0.6 }),
      false,
    );
    this.leavingFace = this.add(
      new MeshBasicMaterial({
        map: this.screens.robot,
        alphaMap: phoneMask,
        transparent: true,
        toneMapped: false,
      }),
      false,
    );
  }

  private add<M extends Material>(material: M, visible = true) {
    const mesh = new Mesh(QUAD, material);
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    mesh.visible = visible;
    this.group.add(mesh);
    return mesh;
  }

  private fix(material: MeshBasicMaterial, at: Vector3, turn: Quaternion, width: number, height: number): Fixed {
    const home = new Matrix4().compose(at, turn, new Vector3(width, height, 1));
    return { mesh: this.add(material), home, opacity: material.opacity };
  }

  /** The one screen material shows a single machine at a time, so the other pictures are found only here. */
  dispose() {
    for (const texture of [...this.prints, ...Object.values(this.screens)]) texture.dispose();
  }

  /** Draws all prints again, in the current language. */
  redraw() {
    for (const { canvas, width, height } of this.sheets) {
      canvas.width = width;
      canvas.height = height;
    }
    this.drawPrints();
    for (const texture of this.prints) {
      texture.needsUpdate = true;
      this.renderer.initTexture(texture);
    }
    // The graphics card has its copies now; together these canvases hold some 40 MB.
    for (const { canvas } of this.sheets) canvas.width = canvas.height = 0;
  }

  setNight(night: boolean) {
    this.tableLight.opacity = this.tableLight.mesh.material.opacity = night ? TABLE_GLOW.night : TABLE_GLOW.day;
  }

  /** The picture on this screen has changed. */
  refresh(screen: ScreenOf) {
    this.screens[screen].needsUpdate = true;
  }

  /** Lights the screen on `glass`. */
  showScreen(screen: ScreenOf, brightness: number, glass: LivePlate, visible = true) {
    cover(this.screen, glass, visible ? 1 : 0, screen === "laptop" ? 0.99 : 0.989);
    const { material } = this.screen;
    material.emissiveMap = this.screens[screen];
    material.alphaMap = this.masks[screen];
    material.emissiveIntensity = brightness;
  }

  hide() {
    const { boardFront, chip, screen, boardBack, phoneBack, laptopLid, battery, leavingFace } = this;
    for (const print of [boardFront, chip, screen, boardBack, phoneBack, laptopLid, battery, leavingFace]) {
      print.visible = false;
    }
    for (const { mesh } of [this.touchpad, this.keyboard, ...this.touches, ...this.rainbow, this.speakerScreen]) {
      mesh.visible = false;
    }
  }
}

function haloCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d");
  if (!c) return canvas;
  const fade = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, "rgba(255,255,255,.95)");
  fade.addColorStop(0.25, "rgba(255,255,255,.4)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  return canvas;
}
