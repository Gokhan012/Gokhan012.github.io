import type { Camera, Material, Scene, WebGLRenderer } from "three";

/** Lets the browser draw between two long pieces of work. Timers and frames may stand still in a test. */
export const breathe = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(undefined);
  });

/** Parts of three.js 0.128 that its types leave out. */
interface Uniforms {
  constructor: new (gl: WebGLRenderingContext, program: WebGLProgram) => Uniforms;
}
interface Program {
  program: WebGLProgram;
  getUniforms: () => Uniforms;
}
interface MaterialState {
  currentProgram?: Program | undefined;
}

/**
 * Turns the shaders of everything in `scene` into programs for the graphics card, all at the same time and without
 * blocking the page. Three.js asks for the uniforms of each program at once, which makes the browser finish one after
 * the other. Here it gets an empty list first and the real one as soon as something is drawn.
 */
export async function preparePrograms(renderer: WebGLRenderer, scene: Scene, camera: Camera, stopped: () => boolean) {
  const gl = renderer.getContext();
  const parallel = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  if (!parallel) return;
  const started = new Set<WebGLProgram>();
  const ask = gl.getProgramParameter.bind(gl);
  const { debug } = renderer;
  const own = Object.getOwnPropertyDescriptor(gl, "getProgramParameter");
  const check = debug.checkShaderErrors;
  debug.checkShaderErrors = false;
  gl.getProgramParameter = (program: WebGLProgram, name: number): unknown => {
    if (name !== gl.ACTIVE_UNIFORMS) return ask(program, name);
    started.add(program);
    return 0;
  };
  try {
    renderer.compile(scene, camera);
  } finally {
    Reflect.deleteProperty(gl, "getProgramParameter");
    if (own) Object.defineProperty(gl, "getProgramParameter", own);
    debug.checkShaderErrors = check;
  }

  for (const program of (renderer.info.programs ?? []) as unknown as Program[]) {
    if (!started.has(program.program)) continue;
    const Kind = program.getUniforms().constructor;
    let real: Uniforms | undefined;
    program.getUniforms = () => (real ??= new Kind(gl, program.program));
  }
  scene.traverse((object) => {
    const { material } = object as { material?: Material | Material[] };
    if (!material) return;
    for (const item of Array.isArray(material) ? material : [material]) {
      const state = renderer.properties.get(item) as MaterialState;
      if (!state.currentProgram || !started.has(state.currentProgram.program)) continue;
      // Looks up its program again before it is drawn, and so gets the real list.
      state.currentProgram = undefined;
      item.needsUpdate = true;
    }
  });

  for (const program of started) {
    while (!stopped() && !gl.isContextLost() && ask(program, parallel.COMPLETION_STATUS_KHR) === false) await breathe();
    if (stopped()) return;
    if (gl.isContextLost()) throw new Error("The graphics card was taken away");
    if (ask(program, gl.LINK_STATUS) === false) console.error("shader error:", gl.getProgramInfoLog(program));
  }
}
