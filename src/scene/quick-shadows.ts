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
  Texture,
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

/** Each renderer has its own map. This is the one of the renderer that works now. */
let current: DepthTexture | undefined;
/** Stands in the lists of uniforms. Three.js copies those for each material, and gets the map that belongs to it. */
class CurrentMap extends Texture {
  override clone() {
    return (current ?? this) as this;
  }
}

const number = (value: number) => value.toFixed(6);
const list = (values: readonly number[]) => values.map(number).join(",");

/** The numbers of all `looks` as constants for the shader; `place` is where the light of three.js stands. */
function table(name: string, looks: readonly Look[], place: Place, range: readonly [number, number]) {
  const toUnit = new Matrix4().makeTranslation(0.5, 0.5, 0.5).multiply(new Matrix4().makeScale(0.5, 0.5, 0.5));
  const back = toUnit
    .clone()
    .multiply(viewFrom(new Vector3(...place), range))
    .invert();
  const array = (part: string, values: (look: Look) => readonly number[]) =>
    ` const vec4 ${name}${part}[${looks.length}]=vec4[${looks.length}](${looks.map((look) => `vec4(${list(values(look))})`).join(",")});\n`;
  const row = (r: number) => (look: Look) => {
    const m = toUnit.clone().multiply(look.view).multiply(back).elements;
    return [m[r] ?? 0, m[r + 4] ?? 0, m[r + 8] ?? 0, m[r + 12] ?? 0];
  };
  return (
    array("X", row(0)) +
    array("Y", row(1)) +
    array("Z", row(2)) +
    array("Tile", ({ x, y, size }) => [x / WIDTH, y / HEIGHT, size / WIDTH, size / HEIGHT]) +
    array("Side", ({ side, points, fade }) => [...side, 0.5 - fade, points.length]) +
    array("From", ({ from }) => [...from.clone().normalize().toArray(), 0])
  );
}

/**
 * Shader text that adds up what all looks of a table see. Loops with an end that is not known beforehand, because the
 * same text 16 times over took browsers on Windows seven seconds longer to turn into a program.
 */
function sum(name: string, looks: readonly Look[], facing: boolean) {
  const size = looks[0]?.size ?? 1;
  const [first = 1, second = 1, third = 1] = looks.find((look) => look.points.length > 1)?.points ?? [];
  return `  int last=int(ceil(many));
  for(int i=0;i<last;i++){
   vec3 at=vec3(dot(p,${name}X[i]),dot(p,${name}Y[i]),dot(p,${name}Z[i]));vec4 s=${name}Side[i];
   int points=detail>0.0?int(s.w):1;float v=0.0;
   for(int k=0;k<points;k++){
    float far=k>1?${number(third)}:k>0?${number(second)}:s.w>1.5?mix(.75,${number(first)},detail):1.0;
    v+=(k>0?detail:1.0)*look(at,side*far*s.xy,vec2(${number(0.75 / size)},${facing ? number(0.48) : "s.z"}),${name}Tile[i]);
   }
   v/=1.0+detail*(s.w-1.0);
   sum+=min(many-float(i),1.0)*${facing ? `mix(.62,v,smoothstep(-.12,.4,dot(normal,${name}From[i].xyz)))` : "v"};
  }`;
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
  return max(smoothstep(edge.y,.5,max(off.x,off.y)),textureLod(quickDepth,vec3(clamp(at.xy,edge.x,1.0-edge.x)*tile.zw+tile.xy,at.z),0.0));
 }
${table("sun", sunLooks, SUN_PLACE, SUN_RANGE)}${table("sky", skyLooks, SKY_PLACE, SKY_RANGE)} float quickSun(vec3 place,float detail){
  vec4 p=vec4(place,1.0);float sum=0.0,many=mix(${number(LEAST_LOOKS)},${number(LOOKS)},detail),side=oddPixel()*2.0-1.0;
${sum("sun", sunLooks, false)}
  return pairMean(sum/many);
 }
 float quickSky(vec3 place,float detail){
  vec4 p=vec4(place,1.0);float sum=0.0,many=mix(${number(LEAST_LOOKS)},${number(LOOKS)},detail),side=oddPixel()*2.0-1.0;
${sum("sky", skyLooks, false)}
  return pairMean(sum/many);
 }
 /** How much of the surroundings a surface sees that faces \`normal\`. */
 float quickReach(vec3 place,vec3 normal,float detail){
  vec4 p=vec4(place,1.0);float sum=0.0,many=mix(${number(LEAST_LOOKS)},${number(LOOKS)},detail),side=oddPixel()*2.0-1.0;
${sum("sky", skyLooks, true)}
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
  #ifdef STANDARD
  shadow=quickSun(p,-radius-1.0);
  #else
  if(radius<-6.0)shadow=quickSky(p,-radius-8.0);else shadow=quickSun(p,-radius-1.0);
  #endif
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
  const placeholder = new CurrentMap();
  for (const name of ["standard", "physical", "shadow"]) {
    const uniforms = (ShaderLib as unknown as Record<string, { uniforms: Record<string, IUniform> }>)[name]?.uniforms;
    if (uniforms) uniforms.quickDepth = { value: placeholder };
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
/** The geometry that is drawn at this moment. */
let repeated: Repeated | undefined;

const repeat = (_: unknown, __: unknown, ___: unknown, geometry: Repeated, with_: Material) => {
  if (with_ !== material) return;
  repeated = geometry;
  geometry.isInstancedBufferGeometry = true;
  geometry.instanceCount = geometry._maxInstanceCount = drawn;
};
const once = (_: unknown, __: unknown, ___: unknown, geometry: Repeated) => {
  geometry.isInstancedBufferGeometry = false;
  repeated = undefined;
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
  /** The graphics card compares and smooths it by itself. */
  private readonly depth = new DepthTexture(WIDTH, HEIGHT, UnsignedShortType);
  private readonly target = new WebGLRenderTarget(WIDTH, HEIGHT, {
    depthTexture: this.depth,
    format: RedFormat,
    type: UnsignedByteType,
  });
  /** Sees everything; the shader places each look by itself. */
  private readonly camera = new OrthographicCamera(-1e5, 1e5, 1e5, -1e5, -1e5, 1e5) as Camera;
  private readonly material = depthMaterial();
  private readonly renderer: WebGLRenderer;
  /** The graphics card can draw into the map. */
  readonly complete: boolean;

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    this.camera.layers.set(CASTERS);
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const { target, depth } = this;
    this.use();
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
    this.complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    renderer.setRenderTarget(null);
  }

  static fits({ capabilities }: WebGLRenderer) {
    return capabilities.isWebGL2 && capabilities.maxTextureSize >= Math.max(WIDTH, HEIGHT);
  }

  /** Materials that are prepared from now on get this map. */
  use() {
    current = this.depth;
  }

  /** `detail`: 0 on slow devices, 1 on fast ones. */
  draw(scene: Scene, ground: Vector3, size: number, detail: number) {
    const { renderer } = this;
    const { uniforms } = this.material;
    if (uniforms.ground) uniforms.ground.value = ground;
    if (uniforms.size) uniforms.size.value = size;
    this.use();
    material = this.material;
    drawn = 2 * Math.ceil(LEAST_LOOKS + (LOOKS - LEAST_LOOKS) * detail);
    const clear = renderer.autoClear;
    renderer.autoClear = true;
    scene.overrideMaterial = this.material;
    try {
      renderer.setRenderTarget(this.target);
      renderer.render(scene, this.camera);
    } finally {
      if (repeated) repeated.isInstancedBufferGeometry = false;
      repeated = undefined;
      renderer.setRenderTarget(null);
      scene.overrideMaterial = null;
      renderer.autoClear = clear;
    }
  }

  dispose() {
    if (current === this.depth) current = undefined;
    this.depth.dispose();
    this.target.dispose();
    this.material.dispose();
  }
}
