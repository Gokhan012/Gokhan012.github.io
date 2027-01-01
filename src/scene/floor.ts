import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  ShadowMaterial,
  sRGBEncoding,
  Vector2,
  WebGLRenderTarget,
  type Group,
  type Object3D,
  type Scene,
  type WebGLRenderer,
} from "three";

import type { Stop } from "./contract";
import { contextOf, createCanvas } from "./drawing";
import { HALF_PI, mix } from "./math";
import type { CameraRig } from "./rig";
import { viewAt } from "./views";

const MIRROR_SCALE = 0.34;

function shadowSpot() {
  const canvas = createCanvas(256, 256);
  const c = contextOf(canvas);
  const fade = c.createRadialGradient(128, 128, 10, 128, 128, 127);
  fade.addColorStop(0, "rgba(0,0,0,.75)");
  fade.addColorStop(0.45, "rgba(0,0,0,.4)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = fade;
  c.fillRect(0, 0, 256, 256);
  return new CanvasTexture(canvas);
}

/** A satin floor: it catches the shadow and mirrors what stands on it, slightly blurred. */
export class Floor {
  /** Off on slow devices. */
  mirroring = true;
  private readonly mirror = new WebGLRenderTarget(4, 4, { encoding: sRGBEncoding });
  private readonly camera = new PerspectiveCamera(24, 1, 10, 12000);
  private readonly uniforms = {
    mir: { value: this.mirror.texture },
    res: { value: new Vector2(1, 1) },
    gloss: { value: 1 },
    fade: { value: new Vector2(0, 0.01) },
    seed: { value: 0 },
  };
  private readonly material = new ShadowMaterial({ opacity: 0.62 });
  private readonly mesh = new Mesh(new PlaneGeometry(9000, 9000), this.material);
  /** Soft dark spot under the model. */
  private readonly spotMaterial = new MeshBasicMaterial({
    map: shadowSpot(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.2,
  });
  private readonly spot = new Mesh(new PlaneGeometry(1, 1), this.spotMaterial);
  private readonly pixels = new Vector2();
  private skipped = false;
  private readonly hidden: Object3D[];

  constructor(scene: Scene, model: Group, room: Object3D) {
    this.mesh.rotation.x = this.spot.rotation.x = -HALF_PI;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
    model.add(this.spot);
    this.hidden = [this.mesh, this.spot, room];
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", "varying vec3 vP;void main() {")
        .replace("#include <fog_vertex>", "#include <fog_vertex>\n vP=(viewMatrix*worldPosition).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "void main() {",
          "uniform sampler2D mir;uniform vec2 res,fade;uniform float gloss,seed;varying vec3 vP;\nvoid main() {",
        )
        .replace(
          "gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );",
          `
  float sh=opacity*(1.0-getShadowMask());vec2 u=gl_FragCoord.xy/res;u.y=1.0-u.y;float an=seed==0.0?0.0:6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+seed);vec4 m=vec4(0.0);
  #if __VERSION__ >= 300
  bool quick=QUICK(directionalLightShadows[0].shadowRadius);if(quick)an=oddPixel()*.7;
  #endif
  for(int i=0;i<9;i++){float q=float(i),t=q*2.39996+an;m+=texture2D(mir,u+vec2(cos(t),sin(t)*1.9)*sqrt((q+.5)/9.0)*.011);}m/=9.0;
  #if __VERSION__ >= 300
  if(quick)m=vec4(pairMean(m.r),pairMean(m.g),pairMean(m.b),pairMean(m.a));
  #endif
  float cosT=clamp(dot(normalize(-vP),normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz)),0.0,1.0),f=gloss*smoothstep(fade.x,fade.y,1.0-u.y)*mix(.07,.5,pow(1.0-cosT,3.0));
  float a=m.a*f+sh*(1.0-m.a*f);gl_FragColor=vec4(m.rgb*f/max(a,.001),a);`,
        );
    };
  }

  dispose() {
    this.mirror.dispose();
  }

  /** Runs `draw` without floor, dark spot and room. */
  without(draw: () => void) {
    for (const object of this.hidden) object.visible = false;
    draw();
    for (const object of this.hidden) object.visible = true;
  }

  /** The picture size the mirror is looked up in. */
  setPixels(width: number, height: number) {
    this.uniforms.res.value.set(width, height);
  }

  setSeed(seed: number) {
    this.uniforms.seed.value = seed;
  }

  /** The hard shadows cover less than the soft ones and would look too dark. */
  setShadow(hard: boolean) {
    this.material.opacity = hard ? 0.42 : 0.62;
  }

  place(rig: CameraRig, from: Stop, to: Stop) {
    const a = viewAt(from).shadow;
    const b = viewAt(to).shadow;
    this.spot.scale.set(mix(a[0], b[0], rig.share), mix(a[1], b[1], rig.share), 1);
    this.spot.position.set(rig.ground.x, rig.size * 0.002, rig.ground.z);
  }

  /** Draws the scene small and from below the floor. While something moves, every second time is enough. */
  reflect(renderer: WebGLRenderer, scene: Scene, rig: CameraRig, moving: boolean) {
    const { gloss, fade } = this.uniforms;
    const { camera } = rig;
    gloss.value = this.mirroring && camera.position.y > 4 ? 1 - 0.7 * rig.faceShare : 0;
    if (rig.wide) fade.value.set(-0.02, -0.01);
    else fade.value.set(mix(0.34, 0, rig.phoneShare), mix(0.5, 0.08, rig.phoneShare));
    if (!gloss.value) return;
    const pixels = renderer.getDrawingBufferSize(this.pixels);
    const width = Math.max(8, Math.round(pixels.x * MIRROR_SCALE));
    const height = Math.max(8, Math.round(pixels.y * MIRROR_SCALE));
    if (this.mirror.width !== width || this.mirror.height !== height) this.mirror.setSize(width, height);
    this.setPixels(pixels.x, pixels.y);
    if (moving && (this.skipped = !this.skipped)) return;
    const below = this.camera;
    below.fov = camera.fov;
    below.aspect = camera.aspect;
    below.near = camera.near;
    below.far = camera.far;
    below.position.set(camera.position.x, -camera.position.y, camera.position.z);
    below.lookAt(rig.focus.x, -rig.focus.y, rig.focus.z);
    below.setViewOffset(rig.width, rig.height, rig.offsetX, -rig.offsetY, rig.width, rig.height);
    this.without(() => {
      const clear = renderer.autoClear;
      renderer.autoClear = true;
      renderer.setRenderTarget(this.mirror);
      renderer.render(scene, below);
      renderer.setRenderTarget(null);
      renderer.autoClear = clear;
    });
  }
}
