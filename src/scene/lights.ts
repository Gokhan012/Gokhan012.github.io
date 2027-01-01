import { DirectionalLight, HemisphereLight, type Scene, type Vector3, type WebGLRenderer } from "three";

import { halton, mix } from "./math";
import { MAP_HALF, QuickMap, SKY_PLACE, SKY_RANGE, SUN_PLACE, SUN_RANGE, skyPoint, sunPoint } from "./quick-shadows";
import { drawnByProcessor, LIVE, SMALL_PARTS } from "./renderer";

/** Light thrown back by the table of each room. */
const TABLES = [
  [0.16, 0.12, 0.08],
  [0.36, 0.17, 0.1],
  [0.3, 0.17, 0.08],
  [0.55, 0.45, 0.35],
] as const;

const SUN_RADIUS = 23;
const SKY_RADIUS = 13;
const SUN_BIAS = -0.0004;
const SKY_BIAS = -0.0006;
/** So far in front of everything that nothing shades it. */
const LIT = -10;

/** Sun, sky and the light from the table. */
export class Lights {
  private readonly bounce = new HemisphereLight(0xffffff, 0x888888, 0.22);
  private readonly sun = new DirectionalLight(0xfff1e0, 1.55);
  /** Has no colour; its shadow finds corners the surrounding light cannot reach. */
  private readonly sky = new DirectionalLight(0xffffff, 0);
  private readonly pair = [this.sun, this.sky] as const;
  private size = 1;
  /**
   * Moving pictures get their shadows from one map for each light: without WebGL 2, when the processor has to draw, and
   * in tests that compare the movement with `legacy/`.
   */
  plain: boolean;
  /** Such shadows have wide, smooth edges. Only those tests want the hard ones. */
  wide = true;
  /** Of the last moving picture. */
  private detail = 1;
  /** For measurements: no shadow falls anywhere. */
  private off = false;
  private readonly ground: Vector3;
  /** Missing without WebGL 2; then the old, cheaper shadows stay. */
  private readonly map: QuickMap | undefined;

  constructor(renderer: WebGLRenderer, scene: Scene, ground: Vector3) {
    this.ground = ground;
    const { bounce, sun, sky } = this;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = SUN_RADIUS;
    sun.shadow.bias = SUN_BIAS;
    sky.shadow.mapSize.set(512, 512);
    sky.shadow.radius = SKY_RADIUS;
    sky.shadow.bias = SKY_BIAS;
    for (const light of this.pair) {
      light.castShadow = true;
      light.shadow.autoUpdate = false;
    }
    for (const light of [bounce, sun, sky]) {
      light.layers.enable(LIVE);
      light.layers.enable(SMALL_PARTS);
    }
    if (renderer.capabilities.isWebGL2) this.map = new QuickMap(renderer);
    this.plain = !this.map || drawnByProcessor(renderer);
    scene.add(bounce, sun, sun.target, sky, sky.target);
  }

  /** Before materials are prepared. */
  use() {
    this.map?.use();
  }

  setNight(night: boolean) {
    this.sun.intensity = night ? 1.15 : 1.55;
    this.sun.color.set(night ? 0xffc08a : 0xfff1e0);
    this.bounce.intensity = night ? 0.12 : 0.22;
  }

  /** Points the lights at the model standing on `ground`. */
  aim(size: number, from: number, to: number, share: number) {
    this.size = size;
    const a = TABLES[from] ?? TABLES[0];
    const b = TABLES[to] ?? TABLES[0];
    this.bounce.groundColor.setRGB(
      mix(a[0], b[0], share) * 1.5,
      mix(a[1], b[1], share) * 1.5,
      mix(a[2], b[2], share) * 1.5,
    );
    const { sun, sky } = this;
    sun.target.position.copy(this.ground);
    sky.target.position.copy(this.ground);
    this.place(-1);
    const half = size * MAP_HALF;
    for (const light of this.pair) {
      const { camera } = light.shadow;
      camera.left = camera.bottom = -half;
      camera.right = camera.top = half;
      const [near, far] = light === sun ? SUN_RANGE : SKY_RANGE;
      camera.near = size * near;
      camera.far = size * far;
      camera.updateProjectionMatrix();
    }
    this.sharp();
  }

  /** Light position for pass `pass` of the refined picture, or the plain position for -1. */
  private place(pass: number) {
    const { sun, sky, size, ground } = this;
    const angle = pass * 2.39996;
    sun.position.set(...(pass < 0 ? SUN_PLACE : sunPoint(halton(pass, 2) - 0.5, halton(pass, 3) - 0.5)));
    sky.position.set(...(pass < 0 ? SKY_PLACE : skyPoint(halton(pass, 5), angle)));
    for (const light of this.pair) light.position.multiplyScalar(size).add(ground);
    this.updateShadows();
  }

  setOff(off: boolean) {
    this.off = off;
    this.sun.shadow.bias = off ? LIT : SUN_BIAS;
    this.sky.shadow.bias = off ? LIT : SKY_BIAS;
  }

  updateShadows() {
    this.sun.shadow.needsUpdate = true;
    this.sky.shadow.needsUpdate = true;
  }

  /** One picture with soft shadows while something moves. `detail`: 0 on slow devices, 1 on fast ones. */
  quick(scene: Scene, detail: number) {
    if (!this.map || this.plain) {
      this.mirrored();
      if (this.wide) this.sun.shadow.radius = this.sky.shadow.radius = this.map ? -19 : -3;
      return;
    }
    this.map.draw(scene, this.ground, this.size, detail);
    this.detail = detail;
    this.soft();
  }

  /** Takes the shadows from the map of the last moving picture. */
  private soft() {
    const { sun, sky, size, detail } = this;
    sun.shadow.radius = -1 - detail;
    sky.shadow.radius = -8 - detail;
    sun.shadow.normalBias = size * 0.005;
    // Both lights have no map of their own now, but places are still looked up through them.
    for (const light of this.pair) {
      light.updateMatrixWorld();
      light.target.updateMatrixWorld();
      light.shadow.updateMatrices(light);
      light.shadow.needsUpdate = false;
    }
  }

  /**
   * Between two passes of the refined picture: the light stands still for the lamps that are drawn over it, or they
   * would flicker with its many places.
   */
  steady() {
    if (!this.map || this.plain) return;
    this.place(-1);
    this.soft();
  }

  /** Cheap hard shadows, good enough for the blurred mirror picture on the floor of the settled picture. */
  mirrored() {
    this.updateShadows();
    this.coarse(this.map ? 16 : 0);
  }

  private coarse(below: number) {
    const { sun, sky, size } = this;
    sun.shadow.radius = -4 - below;
    sky.shadow.radius = -9 - below;
    sun.shadow.normalBias = size * 0.0062;
    sky.shadow.normalBias = size * 0.012;
  }

  sharp() {
    const { sun, sky, size } = this;
    sun.shadow.radius = SUN_RADIUS;
    sky.shadow.radius = SKY_RADIUS;
    sun.shadow.normalBias = size * 0.003;
    sky.shadow.normalBias = size * 0.006;
  }

  /** One of many slightly different light positions; their average gives soft shadows. */
  refine(pass: number) {
    this.place(pass);
    this.sun.shadow.radius = SUN_RADIUS * 0.45;
    this.sky.shadow.radius = 17;
    if (!this.off) this.sun.shadow.bias = SUN_BIAS - pass * 1e-7;
  }

  endRefine() {
    this.sun.shadow.radius = SUN_RADIUS;
    this.sky.shadow.radius = SKY_RADIUS;
    if (!this.off) this.sun.shadow.bias = SUN_BIAS;
  }

  dispose() {
    this.map?.dispose();
  }
}
