import {
  DataTexture,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  RGBAFormat,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from "three";

import { roomImages } from "./assets";
import type { Motion } from "./contract";
import { clamp, glide, PI, smooth } from "./math";
import type { CameraRig } from "./rig";
import { groundsByDay, groundsByNight } from "./tone";

/** Camera distance at which each room was photographed, on phones and on wide screens. */
const DISTANCES = { phone: [513, 1030, 2751, 3080], wide: [297, 618, 1593, 1784] } as const;
/** One pixel in the colour of each room, until its picture has arrived. */
const FIRST_COLOURS = [
  [28, 34, 28],
  [74, 38, 22],
  [70, 58, 48],
  [206, 186, 168],
] as const;

const onePixel = (colour: readonly number[]) => {
  const texture = new DataTexture(new Uint8Array([...colour, 255]), 1, 1, RGBAFormat);
  texture.needsUpdate = true;
  return texture;
};

const vertexShader = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}";
const fragmentShader = `uniform sampler2D tA,tB;uniform float mixv,blur,wideF,open0;uniform vec2 lens,off,sc,half0;uniform vec3 bg;varying vec2 u;
 vec3 pic(sampler2D t,float s){vec2 q=((u*2.-1.)+off)*lens*s/half0*.5+.5;if(blur<.02)return texture2D(t,q).rgb;vec3 c=vec3(0.);for(int i=0;i<5;i++){float k=float(i),a=k*2.39996;c+=texture2D(t,q+vec2(cos(a),sin(a)*half0.x/half0.y)*sqrt((k+.5)/5.)*.05*blur,blur*4.6).rgb;}return c/5.;}
 void main(){vec3 c=mixv<=0.?pic(tA,sc.x):mixv>=1.?pic(tB,sc.y):mix(pic(tA,sc.x),pic(tB,sc.y),mixv);float g;
  if(wideF>.5)g=max(max(smoothstep(.66,.3,u.x)*.95,smoothstep(.13,.0,u.y)),smoothstep(.76,.92,u.y)*.78);else g=max(smoothstep(.47,.27,u.y)*mix(1.,.72,open0),smoothstep(.72,.9,u.y)*.74);
  gl_FragColor=vec4(mix(c,bg,g),1.);}`;

/**
 * The room behind each machine: pictures ray traced from the same camera angle, with scanned wood, stone and
 * furniture from Poly Haven (CC0). The side with the text fades to the page colour.
 */
export class Room {
  private readonly uniforms = {
    tA: { value: null as Texture | null },
    tB: { value: null as Texture | null },
    mixv: { value: 0 },
    blur: { value: 0 },
    lens: { value: new Vector2(1, 1) },
    off: { value: new Vector2() },
    sc: { value: new Vector2(1, 1) },
    half0: { value: new Vector2(0.19, 0.3) },
    bg: { value: new Vector3() },
    wideF: { value: 0 },
    open0: { value: 0 },
  };
  readonly mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({ uniforms: this.uniforms, depthTest: false, depthWrite: false, vertexShader, fragmentShader }),
  );
  private readonly renderer: WebGLRenderer;
  private readonly onArrive: () => void;
  private readonly pictures: Texture[] = FIRST_COLOURS.map(onePixel);
  private readonly grounds = groundsByDay.map(() => new Vector3());
  private night = false;
  private wide: boolean | undefined;

  constructor(renderer: WebGLRenderer, onArrive: () => void) {
    this.renderer = renderer;
    this.onArrive = onArrive;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.colourGrounds();
  }

  private colourGrounds() {
    for (const [i, colour] of (this.night ? groundsByNight : groundsByDay).entries()) {
      this.grounds[i]?.set(...colour).divideScalar(255);
    }
  }

  setNight(night: boolean) {
    this.night = night;
    this.colourGrounds();
    if (this.wide !== undefined) this.load(this.wide, true);
  }

  /** Fetches the pictures for this screen form. */
  load(wide: boolean, again = false) {
    if (wide === this.wide && !again) return;
    this.wide = wide;
    const { night } = this;
    for (const [i, loading] of roomImages(wide, night).entries()) {
      loading
        .then((image) => {
          if (wide !== this.wide || night !== this.night) return;
          const texture = new Texture(image);
          texture.minFilter = LinearMipmapLinearFilter;
          texture.anisotropy = 4;
          texture.needsUpdate = true;
          this.renderer.initTexture(texture);
          this.pictures[i]?.dispose();
          this.pictures[i] = texture;
          this.onArrive();
        })
        .catch(() => undefined); // the plain colour stays
    }
  }

  dispose() {
    this.wide = undefined;
    for (const picture of this.pictures) picture.dispose();
  }

  update({ from, to, progress }: Motion, rig: CameraRig) {
    const { uniforms: u } = this;
    const { wide, zoom } = rig;
    const still = from === to || progress >= 1;
    const mixed = smooth(from === to ? 1 : clamp((progress - 0.28) / 0.44));
    const distances = DISTANCES[wide ? "wide" : "phone"];
    const scale = Math.min(1.25, rig.distance / (distances[to] ?? 1));
    u.tA.value = this.pictures[from] ?? null;
    u.tB.value = this.pictures[to] ?? null;
    u.mixv.value = still ? 1 : mixed;
    const closeBlur = zoom.share * (zoom.view === "drive" ? 0.1 : 0.75);
    u.blur.value = still ? closeBlur : Math.max(Math.pow(Math.sin(progress * PI), 0.6), closeBlur);
    u.sc.value.set(still ? scale : 1 - 0.2 * glide(progress), still ? scale : 1 + 0.22 * (1 - glide(progress)));
    u.lens.value.set(rig.slopeX, rig.slopeY);
    u.off.value.set(wide ? -0.47 : 0, (-2 * rig.offsetY) / rig.height);
    if (wide) u.half0.value.set(0.62, 0.225);
    else u.half0.value.set(0.19, 0.3);
    const a = this.grounds[from];
    const b = this.grounds[to];
    if (a && b) u.bg.value.copy(a).lerp(b, mixed);
    u.wideF.value = wide ? 1 : 0;
    u.open0.value = rig.phoneShare;
  }
}
