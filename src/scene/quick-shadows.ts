import {
  BackSide,
  DepthTexture,
  Matrix4,
  OrthographicCamera,
  RedFormat,
  ShaderLib,
  ShaderMaterial,
  UnsignedByteType,
  UnsignedShortType,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type BufferGeometry,
  type Camera,
  type IUniform,
  type Material,
  type Mesh,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";

import { clamp, halton } from "./math";

// Shadows of the moving picture. The settled picture is the average of 32 passes: the sun is a small area, and the sky
// shines from everywhere. Here one picture has to look the same. So the depth of the scene is drawn from 16 points of
// the sun and 16 directions of the sky into one large map, with a single call per object that repeats it 32 times.
// Real shadows from many points are sharp where things touch and soft further away, without any guessing.

/** Only things that throw a shadow are on this layer, for the camera of the map. */
const CASTERS = 4;
/** Half the width of the shadow maps, and the range of their depth, in sizes of the scene. */
export const MAP_HALF = 1.15;
export const SUN_RANGE = [0.5, 6] as const;
export const SKY_RANGE = [0.3, 6] as const;

type Place = readonly [x: number, y: number, z: number];
/** From the ground to the lights, in sizes of the scene. */
export const SUN_PLACE: Place = [-1.1, 2.4, 1.2];
export const SKY_PLACE: Place = [-0.15, 2.6, 0.5];

/** A point of the sun; `u` and `v` go from -0.5 to 0.5. */
export const sunPoint = (u: number, v: number): Place => [
  SUN_PLACE[0] - u * 0.62,
  SUN_PLACE[1] + v * 0.31,
  SUN_PLACE[2] - u * 0.62,
];
/** A point of the sky; `up` goes from 0 to 1. */
export const skyPoint = (up: number, angle: number): Place => {
  const y = 0.12 + 0.88 * up;
  const k = Math.sqrt(1 - y * y);
  return [2.7 * k * Math.cos(angle), 2.7 * y, 2.7 * k * Math.sin(angle)];
};

const LOOKS = 16;
const LEAST_LOOKS = 8;
const SUN_TILE = 448;
const SKY_TILE = 224;
const WIDTH = 4 * SUN_TILE;
const HEIGHT = 4 * SUN_TILE + 2 * SKY_TILE;

/** One small picture in the large map: what a light sees from `from`. */
interface Look {
  from: Vector3;
  view: Matrix4;
  /** Where neighbouring pixels look, one on each side, and how wide the shadow fades out at the edge; in pictures. */
  side: readonly [number, number];
  /** Shares of `side` at which each pixel looks. On slow devices it is one point near the middle. */
  points: readonly number[];
  fade: number;
  /** Corner and size in pixels. */
  x: number;
  y: number;
  size: number;
}

/** From a place, counted from the ground in sizes of the scene, to the picture of a light at `from`. */
function viewFrom(from: Vector3, [near, far]: readonly [number, number]) {
  const camera = new OrthographicCamera(-MAP_HALF, MAP_HALF, MAP_HALF, -MAP_HALF, near, far);
  camera.position.copy(from);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
}

const turned = (length: number, i: number) => [length * Math.cos(i * 2.39996), length * Math.sin(i * 2.39996)] as const;

// The first looks alone are spread evenly too, because slow devices use fewer.
const sunLooks = Array.from({ length: LOOKS }, (_, i): Look => {
  const from = new Vector3(...sunPoint(halton(i, 2) + 0.5 / LOOKS - 0.5, halton(i + 1, 3) - 0.5));
  const view = viewFrom(from, SUN_RANGE);
  return {
    from,
    view,
    side: [0.0045, 0],
    points: [0.33, 1],
    fade: 0.02,
    x: (i % 4) * SUN_TILE,
    y: Math.floor(i / 4) * SUN_TILE,
    size: SUN_TILE,
  };
});
const skyLooks = Array.from({ length: LOOKS }, (_, i): Look => {
  const from = new Vector3(...skyPoint(0.1 + 0.9 * halton(i + 1, 2), i * 2.39996));
  const view = viewFrom(from, SKY_RANGE);
  // Low light throws long shadows. One of 16 would show as a line on the floor, so they end softer.
  const low = clamp(1.2 / from.y, 1, 3);
  return {
    from,
    view,
    side: turned(0.012 * low * low, i),
    points: low > 1.4 ? [0.2, 0.6, 1] : [1],
    fade: 0.12 * low,
    x: (i % 8) * SKY_TILE,
    y: 4 * SUN_TILE + Math.floor(i / 8) * SKY_TILE,
    size: SKY_TILE,
  };
});

/** A depth map the graphics card compares and smooths by itself. All materials share it, so it is never copied. */
class CompareMap extends DepthTexture {
  override clone() {
    return this;
  }
}
const depth = new CompareMap(WIDTH, HEIGHT, UnsignedShortType);

const number = (value: number) => value.toFixed(6);
const list = (values: readonly number[]) => values.map(number).join(",");

/** Shader text that adds up what all `looks` see. The numbers never change, so they are written into the text. */
function sum(looks: readonly Look[], place: Place, range: readonly [number, number], facing: boolean) {
  const toUnit = new Matrix4().makeTranslation(0.5, 0.5, 0.5).multiply(new Matrix4().makeScale(0.5, 0.5, 0.5));
  const back = toUnit
    .clone()
    .multiply(viewFrom(new Vector3(...place), range))
    .invert();
  return looks
    .map(({ from, view, side, points, fade, x, y, size }, i) => {
      const m = toUnit.clone().multiply(view).multiply(back).elements;
      const row = (r: number) => `dot(p,vec4(${list([m[r] ?? 0, m[r + 4] ?? 0, m[r + 8] ?? 0, m[r + 12] ?? 0])}))`;
      // On the floor a shadow cut off by the edge of the picture would show as a line, on a machine it would be missed.
      const edge = list([0.75 / size, 0.5 - (facing ? 0.02 : fade)]);
      const tile = list([x / WIDTH, y / HEIGHT, size / WIDTH, size / HEIGHT]);
      const see = (point: string) => `look(at,side*${point}*vec2(${list(side)}),vec2(${edge}),vec4(${tile}))`;
      const [first = 1, ...more] = points;
      const extra = more.map((point) => `+detail*${see(number(point))}`).join("");
      const look = `at=vec3(${row(0)},${row(1)},${row(2)});v=${see(more.length ? `mix(.75,${number(first)},detail)` : number(first))};${extra ? `if(detail>0.0)v=(v${extra})/(1.0+detail*${number(more.length)});` : ""}`;
      const turned = `smoothstep(-.12,.4,dot(normal,vec3(${list(from.clone().normalize().toArray())})))`;
      const value = facing ? `mix(.62,v,${turned})` : "v";
      return i < LEAST_LOOKS
        ? ` ${look}sum+=${value};`
        : ` if(many>${number(i)}){${look}sum+=min(many-${number(i)},1.0)*${value};}`;
    })
    .join("\n");
}

/**
 * Two neighbouring pixels look at different points and share the result. That is twice as many points without any
 * noise that could crawl over a moving picture. Graphics cards may measure the step to the next pixel in only one of
 * two rows; in a chessboard pattern that row tells enough, and `dFdx(odd)` has the sign that belongs to it.
 */
export const quickShadowShader = () => `
#if __VERSION__ >= 300
 #define QUICK(radius) ((radius)<0.0&&(radius)>-15.0)
#else
 #define QUICK(radius) false
#endif
#if __VERSION__ >= 300
 uniform highp sampler2DShadow quickDepth;
 float oddPixel(){return mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.0);}
 float pairMean(float a){float odd=oddPixel();return clamp(a-dFdx(a)*dFdx(odd)*(odd-.5),0.0,1.0);}
 float look(vec3 at,vec2 side,vec2 edge,vec4 tile){
  at.xy+=side;vec2 off=abs(at.xy-.5);
  return max(smoothstep(edge.y,.5,max(off.x,off.y)),texture(quickDepth,vec3(clamp(at.xy,edge.x,1.0-edge.x)*tile.zw+tile.xy,at.z)));
 }
 float quickSun(vec3 place,float detail){
  vec4 p=vec4(place,1.0);vec3 at;float v,sum=0.0,many=mix(${number(LEAST_LOOKS)},${number(LOOKS)},detail),side=oddPixel()*2.0-1.0;
${sum(sunLooks, SUN_PLACE, SUN_RANGE, false)}
  return pairMean(sum/many);
 }
 float quickSky(vec3 place,float detail){
  vec4 p=vec4(place,1.0);vec3 at;float v,sum=0.0,many=mix(${number(LEAST_LOOKS)},${number(LOOKS)},detail),side=oddPixel()*2.0-1.0;
${sum(skyLooks, SKY_PLACE, SKY_RANGE, false)}
  return pairMean(sum/many);
 }
 /** How much of the surroundings a surface sees that faces \`normal\`. */
 float quickReach(vec3 place,vec3 normal,float detail){
  vec4 p=vec4(place,1.0);vec3 at;float v,sum=0.0,many=mix(${number(LEAST_LOOKS)},${number(LOOKS)},detail),side=oddPixel()*2.0-1.0;
${sum(skyLooks, SKY_PLACE, SKY_RANGE, true)}
  return pairMean(sum/many);
 }
#endif
`;

/**
 * After the built-in `getShadow`, which is renamed to `settledShadow`. A radius from -15 to 0 asks
 * for the shadows of the moving picture, and its size says for which light.
 */
export const quickShadowChoice = `
float getShadow(sampler2D map,vec2 size,float bias,float radius,vec4 coord){
 float shadow=1.0;
 #if __VERSION__ >= 300
 if(QUICK(radius)){
  vec3 p=coord.xyz;p.z+=bias;
  if(radius<-6.0)shadow=quickSky(p,-radius-8.0);else shadow=quickSun(p,-radius-1.0);
 }else
 #endif
 shadow=settledShadow(map,size,bias,radius<-15.0?radius+16.0:radius,coord);
 return shadow;
}
`;

/**
 * The settled picture averages finished colours, in which half the light looks darker than half shaded, and the points
 * of the sun spread its highlights. These two do the same to one moving picture.
 */
export const likeSettled = `
float likeSettled(float light,float radius){return QUICK(radius)?mix(light,light*light,.15):light;}
float spreadHighlight(float roughness){float a=roughness*roughness;return sqrt(sqrt(a*a+.006));}
`;

/** Gives every material that shows shadows the map. */
export function shareQuickMap() {
  for (const name of ["standard", "physical", "shadow"]) {
    const uniforms = (ShaderLib as unknown as Record<string, { uniforms: Record<string, IUniform> }>)[name]?.uniforms;
    if (uniforms) uniforms.quickDepth = { value: depth };
  }
}

/** Sun and sky take turns, so that fewer repetitions leave out the last looks of both. */
const allLooks = sunLooks.flatMap((look, i) => [look, skyLooks[i] ?? look]);

const depthMaterial = () =>
  new ShaderMaterial({
    side: BackSide,
    uniforms: {
      views: { value: allLooks.map(({ view }) => view) },
      tiles: {
        value: allLooks.map(
          ({ x, y, size }) =>
            new Vector4((2 * x + size) / WIDTH - 1, (2 * y + size) / HEIGHT - 1, size / WIDTH, size / HEIGHT),
        ),
      },
      ground: { value: new Vector3() },
      size: { value: 1 },
    },
    vertexShader: `uniform mat4 views[${allLooks.length}];uniform vec4 tiles[${allLooks.length}];uniform vec3 ground;uniform float size;varying vec2 at;
void main(){vec4 p=views[gl_InstanceID]*vec4(((modelMatrix*vec4(position,1.0)).xyz-ground)/size,1.0);vec4 tile=tiles[gl_InstanceID];at=p.xy;
 gl_Position=vec4(p.xy*tile.zw+tile.xy,p.z,1.0);}`,
    fragmentShader: "varying vec2 at;void main(){if(max(abs(at.x),abs(at.y))>1.0)discard;gl_FragColor=vec4(1.0);}",
  });

interface Repeated extends BufferGeometry {
  isInstancedBufferGeometry?: boolean;
  instanceCount?: number;
  _maxInstanceCount?: number;
}

/** How many looks are drawn now. */
let drawn = 2 * LOOKS;
let material: ShaderMaterial | undefined;

const repeat = (_: unknown, __: unknown, ___: unknown, geometry: Repeated, with_: Material) => {
  if (with_ !== material) return;
  geometry.isInstancedBufferGeometry = true;
  geometry.instanceCount = geometry._maxInstanceCount = drawn;
};
const once = (_: unknown, __: unknown, ___: unknown, geometry: Repeated) => {
  geometry.isInstancedBufferGeometry = false;
};

/** Lets `mesh` throw a shadow, in the settled and in the moving picture. */
export function castShadow(mesh: Mesh) {
  mesh.castShadow = true;
  mesh.layers.enable(CASTERS);
  mesh.onBeforeRender = repeat as unknown as Mesh["onBeforeRender"];
  mesh.onAfterRender = once as unknown as Mesh["onAfterRender"];
}

/** The map that only the moving picture uses. */
export class QuickMap {
  private readonly target = new WebGLRenderTarget(WIDTH, HEIGHT, {
    depthTexture: depth,
    format: RedFormat,
    type: UnsignedByteType,
  });
  /** Sees everything; the shader places each look by itself. */
  private readonly camera = new OrthographicCamera(-1e5, 1e5, 1e5, -1e5, -1e5, 1e5) as Camera;
  private readonly material = depthMaterial();
  private readonly renderer: WebGLRenderer;

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    this.camera.layers.set(CASTERS);
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const { target } = this;
    renderer.setRenderTarget(target);
    renderer.clear();
    // Three.js always adds a colour picture. Only the depth is needed, and the colour would cost 4 MB.
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    gl.drawBuffers([gl.NONE]);
    const handle = (texture: Texture) =>
      (renderer.properties.get(texture) as { __webglTexture: WebGLTexture }).__webglTexture;
    gl.deleteTexture(handle(target.texture));
    renderer.state.bindTexture(gl.TEXTURE_2D, handle(depth));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    renderer.setRenderTarget(null);
  }

  /** `detail`: 0 on slow devices, 1 on fast ones. */
  draw(scene: Scene, ground: Vector3, size: number, detail: number) {
    const { renderer } = this;
    const { uniforms } = this.material;
    if (uniforms.ground) uniforms.ground.value = ground;
    if (uniforms.size) uniforms.size.value = size;
    material = this.material;
    drawn = 2 * Math.ceil(LEAST_LOOKS + (LOOKS - LEAST_LOOKS) * detail);
    const clear = renderer.autoClear;
    renderer.autoClear = true;
    scene.overrideMaterial = this.material;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    renderer.autoClear = clear;
  }

  dispose() {
    depth.dispose();
    this.target.dispose();
    this.material.dispose();
  }
}
