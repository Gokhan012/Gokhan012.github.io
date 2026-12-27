import { DirectionalLight, HemisphereLight, type Scene, type Vector3 } from "three";

import { halton, mix } from "./math";
import { LIVE, SMALL_PARTS } from "./renderer";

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

/** Sun, sky and the light from the table. */
export class Lights {
  private readonly bounce = new HemisphereLight(0xffffff, 0x888888, 0.22);
  private readonly sun = new DirectionalLight(0xfff1e0, 1.55);
  /** Has no colour; its shadow finds corners the surrounding light cannot reach. */
  private readonly sky = new DirectionalLight(0xffffff, 0);
  private size = 1;
  private readonly ground: Vector3;

  constructor(scene: Scene, ground: Vector3) {
    this.ground = ground;
    const { bounce, sun, sky } = this;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = SUN_RADIUS;
    sun.shadow.bias = SUN_BIAS;
    sky.shadow.mapSize.set(512, 512);
    sky.shadow.radius = SKY_RADIUS;
    sky.shadow.bias = -0.0006;
    for (const light of [sun, sky]) {
      light.castShadow = true;
      light.shadow.autoUpdate = false;
    }
    for (const light of [bounce, sun, sky]) {
      light.layers.enable(LIVE);
      light.layers.enable(SMALL_PARTS);
    }
    scene.add(bounce, sun, sun.target, sky, sky.target);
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
    const half = size * 1.15;
    for (const light of [sun, sky]) {
      const { camera } = light.shadow;
      camera.left = camera.bottom = -half;
      camera.right = camera.top = half;
      camera.near = size * (light === sun ? 0.5 : 0.3);
      camera.far = size * 6;
      camera.updateProjectionMatrix();
    }
    this.sharp();
  }

  /** Light position for pass `pass` of the refined picture, or the plain position for -1. */
  private place(pass: number) {
    const { sun, sky, size: s, ground: g } = this;
    if (pass < 0) {
      sun.position.set(g.x - s * 1.1, g.y + s * 2.4, g.z + s * 1.2);
      sky.position.set(g.x - s * 0.15, g.y + s * 2.6, g.z + s * 0.5);
    } else {
      const u = (halton(pass, 2) - 0.5) * 0.62;
      const v = (halton(pass, 3) - 0.5) * 0.62;
      sun.position.set(g.x - s * (1.1 + u), g.y + s * (2.4 + v * 0.5), g.z + s * (1.2 - u));
      const y = 0.12 + 0.88 * halton(pass, 5);
      const angle = pass * 2.39996;
      const k = Math.sqrt(1 - y * y);
      sky.position.set(g.x + s * 2.7 * k * Math.cos(angle), g.y + s * 2.7 * y, g.z + s * 2.7 * k * Math.sin(angle));
    }
    this.updateShadows();
  }

  updateShadows() {
    this.sun.shadow.needsUpdate = true;
    this.sky.shadow.needsUpdate = true;
  }

  /** Cheap shadows while something moves. */
  quick() {
    const { sun, sky, size } = this;
    sun.shadow.radius = -4;
    sky.shadow.radius = -9;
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
    this.sun.shadow.bias = SUN_BIAS - pass * 1e-7;
  }

  endRefine() {
    this.sun.shadow.radius = SUN_RADIUS;
    this.sky.shadow.radius = SKY_RADIUS;
    this.sun.shadow.bias = SUN_BIAS;
  }
}
