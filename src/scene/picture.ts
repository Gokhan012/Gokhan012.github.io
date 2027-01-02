import {
  AddEquation,
  CustomBlending,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  NoBlending,
  OneFactor,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  sRGBEncoding,
  UnsignedByteType,
  Vector2,
  WebGLMultisampleRenderTarget,
  WebGLRenderTarget,
  type Blending,
  type IUniform,
  type Object3D,
  type Texture,
  type WebGLRenderer,
} from "three";

import type { Floor } from "./floor";
import type { Lights } from "./lights";
import { clamp, halton, smooth } from "./math";
import { LIVE, SMALL_PARTS } from "./renderer";
import { LARGEST } from "./quality";
import type { CameraRig } from "./rig";

/** Number of passes in a refined picture. */
export const PASSES = 32;

const screenVertex = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
const partVertex = "uniform vec2 z;varying vec2 u;void main(){u=uv*z;gl_Position=vec4(position.xy,0.,1.);}";
const plainFragment = "uniform sampler2D t;uniform float g;varying vec2 u;void main(){gl_FragColor=texture2D(t,u)*g;}";
const mixFragment =
  "uniform sampler2D t,q;uniform float g,k;uniform vec2 z;varying vec2 u;void main(){vec4 a=texture2D(q,u*z);gl_FragColor=g<=0.0?a:mix(a,min(texture2D(t,u)*k,1.0),g);}";

/** A rectangle over the whole picture, to copy or add pictures. */
class ScreenPass<U extends Record<string, IUniform>> {
  readonly uniforms: U;
  readonly scene = new Scene();

  constructor(uniforms: U, vertexShader: string, fragmentShader: string, blending: Blending) {
    this.uniforms = uniforms;
    const material = new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: OneFactor,
    });
    const mesh = new Mesh(new PlaneGeometry(2, 2), material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }
}

interface Parts {
  renderer: WebGLRenderer;
  scene: Scene;
  rig: CameraRig;
  lights: Lights;
  floor: Floor;
  /** Small glowing things; they are never part of the refined picture. */
  lamps: readonly Object3D[];
  /** Flat things on the LIVE layer. */
  flat: readonly Object3D[];
}

/**
 * Turns the scene into pixels in two ways. While something moves, one quick picture is drawn, smaller if the device
 * is slow. When all stands still, 32 pictures with tiny differences in camera and light are averaged, which gives
 * smooth edges and soft shadows. A screen or lamp that changes is drawn over the finished picture.
 */
export class Picture {
  /** Finished passes. */
  passes = 0;
  /** Size of the quick picture compared to the full one. */
  resolution = 0.75;
  readonly canRefine: boolean;
  private readonly parts: Parts;
  private quick: WebGLMultisampleRenderTarget | undefined;
  private pass: WebGLRenderTarget | undefined;
  private sum: WebGLRenderTarget | undefined;
  private readonly flatCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly add = new ScreenPass(
    { t: { value: null as Texture | null }, g: { value: 1 / PASSES } },
    screenVertex,
    plainFragment,
    CustomBlending,
  );
  private readonly show = new ScreenPass(
    { t: { value: null as Texture | null }, g: { value: 1 }, z: { value: new Vector2(1, 1) } },
    partVertex,
    plainFragment,
    NoBlending,
  );
  private readonly blend = new ScreenPass(
    {
      t: { value: null as Texture | null },
      q: { value: null as Texture | null },
      g: { value: 0 },
      z: { value: new Vector2(1, 1) },
      k: { value: 1 },
    },
    screenVertex,
    mixFragment,
    NoBlending,
  );
  private readonly onlyDepth = new MeshBasicMaterial({ colorWrite: false });
  private readonly pixels = new Vector2();
  private readonly wasVisible: boolean[] = [];
  /** Something on the LIVE layer has to be drawn over the finished picture. */
  private lampsOn = false;

  constructor(parts: Parts) {
    this.parts = parts;
    const { renderer } = parts;
    const gl = renderer.getContext();
    const floats = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");
    this.canRefine = renderer.capabilities.isWebGL2 && floats !== null;
  }

  get started() {
    return this.quick !== undefined;
  }

  restart() {
    this.passes = 0;
    this.lampsOn = false;
  }

  dispose() {
    this.quick?.dispose();
    this.pass?.dispose();
    this.sum?.dispose();
  }

  private hide(objects: readonly Object3D[], draw: () => void) {
    const { wasVisible } = this;
    let any = false;
    for (const [i, object] of objects.entries()) {
      wasVisible[i] = object.visible;
      any ||= object.visible;
      object.visible = false;
    }
    draw();
    for (const [i, object] of objects.entries()) object.visible = wasVisible[i] ?? false;
    return any;
  }

  private withoutLamps(draw: () => void) {
    if (this.hide(this.parts.lamps, draw)) this.lampsOn = true;
  }

  /** One quick picture. Without lamps if a refined one follows, because `present` draws those on top. */
  drawQuick(refined: boolean) {
    if (refined) {
      this.withoutLamps(() => {
        this.renderQuick();
      });
    } else this.renderQuick();
  }

  /** The next `present` also draws screens and lamps. */
  showLive() {
    this.lampsOn = true;
  }

  private renderQuick() {
    const { renderer, scene, rig, floor } = this.parts;
    if (!renderer.capabilities.isWebGL2) {
      renderer.setRenderTarget(null);
      renderer.render(scene, rig.camera);
      return;
    }
    const { x: width, y: height } = renderer.getDrawingBufferSize(this.pixels);
    const largest = LARGEST(rig.ratio);
    // One pixel more, so the edge is mixed with the same empty pixels at every size.
    const roomX = Math.ceil(width * largest) + 1;
    const roomY = Math.ceil(height * largest) + 1;
    if (this.quick?.width !== roomX || this.quick.height !== roomY) {
      this.quick?.dispose();
      this.quick = new WebGLMultisampleRenderTarget(roomX, roomY, {
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        format: RGBAFormat,
        encoding: sRGBEncoding,
        generateMipmaps: false,
      });
      this.show.uniforms.t.value = this.quick.texture;
    }
    // Only a part of the target is used, so a new size costs no new memory and never stutters.
    const partWidth = Math.round(width * this.resolution);
    const partHeight = Math.round(height * this.resolution);
    this.quick.viewport.set(0, 0, partWidth, partHeight);
    floor.setPixels(partWidth, partHeight);
    // One share for both directions: the rounded height would move every line by a part of a pixel.
    const share = partWidth / width;
    this.show.uniforms.z.value.set((share * width) / roomX, (share * height) / roomY);
    renderer.setRenderTarget(this.quick);
    renderer.render(scene, rig.camera);
    renderer.setRenderTarget(null);
    renderer.render(this.show.scene, this.flatCamera);
    floor.setPixels(width, height);
  }

  private prepareTargets() {
    const { x: width, y: height } = this.parts.renderer.getDrawingBufferSize(this.pixels);
    if (this.pass?.width === width && this.pass.height === height) return;
    this.pass?.dispose();
    this.sum?.dispose();
    const options = {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      format: RGBAFormat,
      generateMipmaps: false,
    };
    this.pass = new WebGLRenderTarget(width, height, { ...options, type: UnsignedByteType, encoding: sRGBEncoding });
    this.sum = new WebGLRenderTarget(width, height, { ...options, type: HalfFloatType, depthBuffer: false });
    this.add.uniforms.t.value = this.pass.texture;
    this.blend.uniforms.t.value = this.sum.texture;
  }

  /** Gives back what only the refined picture needs; it starts again from nothing after every movement. */
  forgetRefined() {
    this.pass?.dispose();
    this.sum?.dispose();
    this.pass = this.sum = undefined;
  }

  /** Adds one more pass to the refined picture. */
  refine(live: boolean) {
    this.prepareTargets();
    const { renderer, scene, rig, lights, floor } = this.parts;
    if (!this.pass || !this.sum) return;
    const clear = renderer.autoClear;
    const n = ++this.passes;
    if (n === 1 && lights.mirrorDiffers) {
      lights.mirrored();
      floor.reflect(renderer, scene, rig, false);
      lights.sharp();
    }
    const angle = n * 2.39996;
    const radius = Math.sqrt((n - 0.5) / PASSES);
    rig.moveInLens(Math.cos(angle) * radius, Math.sin(angle) * radius);
    lights.refine(n);
    floor.setSeed(n * 0.618);
    rig.shift(halton(n, 2) - 0.5, halton(n, 3) - 0.5);
    renderer.setRenderTarget(this.pass);
    renderer.autoClear = true;
    this.withoutLamps(() => {
      renderer.render(scene, rig.camera);
    });
    renderer.setRenderTarget(this.sum);
    renderer.autoClear = n === 1;
    renderer.render(this.add.scene, this.flatCamera);
    renderer.setRenderTarget(null);
    renderer.autoClear = clear;
    rig.moveInLens(0, 0);
    lights.endRefine();
    floor.setSeed(0);
    rig.shift(0, 0);
    if (!this.quick) return;
    if (n < PASSES) lights.steady();
    this.present(live);
    if (n < PASSES) lights.sharp();
  }

  /**
   * Shows the quick picture and fades it into the refined one as passes arrive, so shadows never jump.
   * With `live`, screens and lamps are drawn over it.
   */
  present(live: boolean) {
    const { renderer, scene, rig, floor, flat } = this.parts;
    const { camera } = rig;
    if (!this.quick) return;
    const clear = renderer.autoClear;
    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    const { uniforms } = this.blend;
    uniforms.q.value = this.quick.texture;
    uniforms.t.value = (this.sum ?? this.quick).texture;
    uniforms.z.value = this.show.uniforms.z.value;
    uniforms.k.value = PASSES / Math.max(1, this.passes);
    uniforms.g.value = this.sum ? smooth(clamp((this.passes - 6) / (PASSES - 6))) : 0;
    renderer.render(this.blend.scene, this.flatCamera);
    if (live || this.lampsOn) {
      renderer.autoClear = false;
      // First only the depth, so things behind the model stay behind it
      this.hide(flat, () => {
        scene.overrideMaterial = this.onlyDepth;
        floor.without(() => {
          renderer.render(scene, camera);
        });
        scene.overrideMaterial = null;
      });
      camera.layers.set(LIVE);
      renderer.render(scene, camera);
      camera.layers.set(0);
      camera.layers.enable(SMALL_PARTS);
    }
    renderer.autoClear = clear;
  }
}
