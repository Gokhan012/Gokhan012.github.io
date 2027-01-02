import {
  ACESFilmicToneMapping,
  DataTexture,
  EquirectangularReflectionMapping,
  NearestFilter,
  PCFSoftShadowMap,
  PMREMGenerator,
  RepeatWrapping,
  RGBAFormat,
  RGBEEncoding,
  sRGBEncoding,
  Texture,
  UnsignedByteType,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

import { contextOf, createCanvas } from "./drawing";
import { patchShaders } from "./shaders";

/** Three draws the parts on this layer, but the mirror in the floor leaves them out. */
export const SMALL_PARTS = 3;
/** Things that change while the rest of the picture stands still: screens, lamps, glowing keys. */
export const LIVE = 1;

const DAY_EXPOSURE = 0.72;
const NIGHT_EXPOSURE = 0.47;

export function createRenderer(canvas: HTMLCanvasElement) {
  // With WebGL 2 the canvas gets finished pictures, and only screens that change are drawn on top of them. On dense
  // phone screens their outline needs no smoothing of its own, which would cost 50 MB there.
  const antialias = devicePixelRatio < 1.5 || !("WebGL2RenderingContext" in window);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias, powerPreference: "high-performance" });
  patchShaders(softShadows(renderer));
  renderer.outputEncoding = sRGBEncoding;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = DAY_EXPOSURE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  return renderer;
}

export function setExposure(renderer: WebGLRenderer, night: boolean) {
  renderer.toneMappingExposure = night ? NIGHT_EXPOSURE : DAY_EXPOSURE;
}

/** The light of the studio recording. The PNG holds brightness on a logarithmic scale. */
export function studioLight(renderer: WebGLRenderer, image: HTMLImageElement): WebGLRenderTarget {
  const { width, height } = image;
  const context = contextOf(createCanvas(width, height));
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height).data;
  const packed = new Uint8Array(width * height * 4);
  const range = Math.log1p(480);
  const light = [0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4;
      const to = ((height - 1 - y) * width + x) * 4;
      for (let k = 0; k < 3; k++) light[k] = Math.expm1(((pixels[from + k] ?? 0) / 255) * range) / 8;
      const exponent = Math.ceil(Math.log2(Math.max(...light, 1e-6)));
      const scale = 255 / Math.pow(2, exponent);
      for (let k = 0; k < 3; k++) packed[to + k] = Math.min(255, (light[k] ?? 0) * scale);
      packed[to + 3] = exponent + 128;
    }
  }
  const source = new DataTexture(packed, width, height, RGBAFormat, UnsignedByteType);
  source.encoding = RGBEEncoding;
  source.minFilter = source.magFilter = NearestFilter;
  source.generateMipmaps = false;
  source.mapping = EquirectangularReflectionMapping;
  source.needsUpdate = true;
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(source);
  generator.dispose();
  source.dispose();
  return environment;
}

export function grainTexture(image: HTMLImageElement) {
  const texture = new Texture(image);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Without a graphics card browsers let the processor draw, which takes some hundred times longer. */
function drawnByProcessor(renderer: WebGLRenderer) {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name);
}

let soft: boolean | undefined;

/**
 * Whether moving pictures get the shadows of `QuickMap`. Decided once, because the shaders are changed only once. A
 * scene that is built again later may only get WebGL 1; it never has them, and the shaders check that themselves.
 */
export function softShadows(renderer: WebGLRenderer) {
  const { isWebGL2 } = renderer.capabilities;
  soft ??= isWebGL2 && !drawnByProcessor(renderer);
  return soft && isWebGL2;
}
