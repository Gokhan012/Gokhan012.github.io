import { PerspectiveCamera, Vector3 } from "three";

import type { Motion } from "./contract";
import { clamp, mix, PI } from "./math";
import { SMALL_PARTS } from "./renderer";
import { cameraShare, mixViews, transitionOf, viewAt, zoomedView, type View, type Zoom } from "./views";

const FIELD = 24;
const TAN = Math.tan((FIELD * PI) / 360);
/** On wide screens the model stands right of the text. */
const SIDE_SHIFT = 0.235;

const emptyView = (): View => ({ yaw: 0, pitch: 0, x: 0, y: 0, z: 0, width: 1, height: 1 });

/** The camera, the size of the picture and the way the camera looks at the model. */
export class CameraRig {
  readonly camera = new PerspectiveCamera(FIELD, 1, 10, 12000);
  /** CSS pixels. */
  width = 0;
  height = 0;
  wide = false;
  /** Device pixels per CSS pixel. */
  ratio = 0;
  /** The point the camera looks at. */
  readonly focus = new Vector3();
  /** Middle of the model, without any close view. */
  readonly ground = new Vector3();
  /** Size of the model. */
  size = 1;
  distance = 1;
  /** Share of the way between two stops. */
  share = 1;
  zoom: Zoom = { view: "phone", share: 0 };
  private readonly home = new Vector3();
  private lens = 0;
  private readonly from = emptyView();
  private readonly to = emptyView();
  private readonly now = emptyView();
  private readonly right = new Vector3();
  private readonly up = new Vector3();

  constructor() {
    this.camera.layers.enable(SMALL_PARTS);
  }

  /** Slopes of the picture edges, for the room behind the model. */
  get slopeX() {
    return TAN * this.camera.aspect;
  }
  get slopeY() {
    return TAN;
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.wide = width >= 960;
    this.ratio = Math.min(this.ratio || (width < 700 ? 2 : 1.6), devicePixelRatio || 1);
    this.camera.aspect = width / height;
  }

  private shareOf(view: Zoom["view"]) {
    return this.zoom.view === view ? this.zoom.share : 0;
  }
  /** 0-1: how far the phone fills the screen. */
  get phoneShare() {
    return this.shareOf("phone");
  }
  get faceShare() {
    return this.shareOf("face");
  }

  get offsetX() {
    return this.wide ? -this.width * SIDE_SHIFT : 0;
  }
  /** Lifts the model above the text on phones. */
  get offsetY() {
    const { wide, height } = this;
    if (this.zoom.view === "laptop") return height * (wide ? 0.01 : mix(0.16, 0.2, this.zoom.share));
    return mix(height * (wide ? 0.01 : 0.16), wide ? -22 : -24, this.phoneShare);
  }

  private distanceFor(view: View) {
    const usableWidth = this.wide ? 0.47 : 0.94;
    const full = ((this.height - (this.wide ? 96 : 78)) / this.height) * 1.04;
    const usableHeight = mix(this.wide ? 0.7 : 0.42, full, this.phoneShare);
    return Math.max(view.height / (TAN * usableHeight), view.width / (TAN * this.camera.aspect * usableWidth));
  }

  /** Puts the camera where it belongs for this moment. */
  aim({ from, to, progress }: Motion) {
    const { camera, now, focus } = this;
    zoomedView(this.from, from, this.zoom, this.wide);
    zoomedView(this.to, to, this.zoom, this.wide);
    const share = (this.share = cameraShare(from, to, progress));
    mixViews(now, this.from, this.to, share);
    const kind = transitionOf(from, to);
    const swing = kind
      ? Math.sin(share * PI) * (kind === "assemble" ? 0.14 : 0.07)
      : Math.sin(progress * PI) * (from === to ? 0 : 0.35);
    const yaw = now.yaw + swing;
    const pitch = clamp(now.pitch, this.faceShare > 0 ? -0.1 : 0.05, 1.3);
    this.distance = Math.exp(mix(Math.log(this.distanceFor(this.from)), Math.log(this.distanceFor(this.to)), share));
    const a = viewAt(from);
    const b = viewAt(to);
    this.size = Math.exp(mix(Math.log(a.width + a.height), Math.log(b.width + b.height), share));
    this.ground.set(mix(a.x, b.x, share), mix(a.y, b.y, share), mix(a.z, b.z, share));
    focus.set(now.x, now.y, now.z);
    camera.near = this.distance * 0.2;
    camera.far = this.distance * 4;
    this.home.set(
      focus.x + this.distance * Math.sin(yaw) * Math.cos(pitch),
      focus.y + this.distance * Math.sin(pitch),
      focus.z + this.distance * Math.cos(yaw) * Math.cos(pitch),
    );
    this.lens = this.distance * (to === 0 ? 0.0085 : to === 3 || this.zoom.share > 0 ? 0.003 : 0.0055);
    camera.position.copy(this.home);
    camera.lookAt(focus);
    this.shift(0, 0);
  }

  /** Moves the picture by parts of a device pixel. */
  shift(x: number, y: number) {
    const { width, height, ratio } = this;
    this.camera.setViewOffset(width, height, this.offsetX + x / ratio, this.offsetY + y / ratio, width, height);
  }

  /** Moves the camera inside its lens opening and keeps the focus: far things become soft. */
  moveInLens(x: number, y: number) {
    const { camera, focus, right, up } = this;
    camera.position.copy(this.home);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    if (!x && !y) return;
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(right, x * this.lens).addScaledVector(up, y * this.lens);
    camera.lookAt(focus);
  }
}
