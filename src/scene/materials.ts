import { Color, type IUniform, type MeshPhysicalMaterial, type Texture, type Vector3 } from "three";

/** Colour, metalness, roughness, clearcoat, then opacity and glow colour if needed. */
export type Finish = readonly [
  colour: string,
  metalness: number,
  roughness: number,
  clearcoat?: number,
  opacity?: number,
  glow?: string,
];

export const finishes = {
  mask: ["#071d38", 0, 0.66, 0.05],
  black: ["#121315", 0.02, 0.48, 0],
  rubber: ["#1b1c1d", 0, 0.88, 0],
  chip: ["#17181b", 0.05, 0.55, 0],
  steel: ["#9da1a6", 1, 0.3, 0],
  alu: ["#8b9097", 1, 0.38, 0],
  dark: ["#25272b", 0.85, 0.36, 0],
  petrol: ["#1a5f66", 0.85, 0.33, 0],
  gold: ["#d9a648", 1, 0.3, 0],
  fr4: ["#8d7b45", 0, 0.7, 0],
  lens: ["#0b1020", 0.2, 0.04, 1],
  coat: ["#3a2d6b", 0.6, 0.08, 1],
  shell: ["#474b52", 0.3, 0.42, 0.08],
  deck: ["#35383e", 0.4, 0.45, 0.05],
  sky: ["#2a6fd6", 0.1, 0.4, 0.2],
  glass: ["#050607", 0.1, 0.06, 1],
  white: ["#ecebe6", 0, 0.42, 0.15],
  cream: ["#dfd8c8", 0, 0.5, 0.12],
  orange: ["#dc5508", 0, 0.45, 0.15],
  tan: ["#b98f63", 0, 0.6, 0],
  red: ["#c22a20", 0, 0.3, 0.5],
  grey: ["#54585e", 0.05, 0.55, 0],
  strip: ["#3a3350", 0, 0.3, 0.3, 0, "#8b6cff"],
} as const satisfies Record<string, Finish>;

export type FinishName = keyof typeof finishes;

export interface Surface {
  color: Color;
  metalness: number;
  roughness: number;
  clearcoat: number;
  opacity?: number;
  glow?: string;
}

export const linear = (colour: string) => new Color(colour).convertSRGBToLinear();

export function surface(finish: FinishName | Finish): Surface {
  const [colour, metalness, roughness, clearcoat = 0, opacity, glow] =
    typeof finish === "string" ? (finishes[finish] as Finish) : finish;
  return { color: linear(colour), metalness, roughness, clearcoat, opacity, glow };
}

/**
 * Reads colour, metalness, roughness and clearcoat from the vertices, so parts of different material
 * share one draw call, and adds a fine surface grain while the picture stands still.
 */
export function vertexFinish(material: MeshPhysicalMaterial, half: Vector3, grain: Texture) {
  material.vertexColors = true;
  material.onBeforeCompile = (shader) => {
    const uniforms = shader.uniforms as Record<string, IUniform>;
    uniforms.mm = { value: half };
    uniforms.grainT = { value: grain };
    shader.vertexShader =
      "attribute vec3 mrv;varying vec3 vMrv;varying vec3 vMm;varying vec3 vNo;uniform vec3 mm;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vMm=position*mm;vNo=normal/mm;vMrv=mrv;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `varying vec3 vMrv;varying vec3 vMm;varying vec3 vNo;uniform vec3 mm;uniform mat3 normalMatrix;uniform sampler2D grainT;
void main() {
 vec4 g1=vec4(.5),g2=vec4(.5);vec3 gn=vec3(0.0);bool still=true;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 still=directionalLightShadows[0].shadowRadius>=0.0;
 #endif
 if(still){
  vec3 no=abs(vNo);
  vec2 gq=no.z>no.x&&no.z>no.y?vMm.xy:no.x>no.y?vMm.yz:vMm.xz;
  g1=texture2D(grainT,gq/34.0);g2=texture2D(grainT,gq/210.0+.37);
  vec2 gs=(g1.xy-.5)+(g2.xy-.5)*.12;
  vec3 gv=no.z>no.x&&no.z>no.y?vec3(gs,0.0):no.x>no.y?vec3(0.0,gs):vec3(gs.x,0.0,gs.y);
  gn=normalMatrix*(gv*mm);gn*=length(gv)/max(length(gn),1e-6);
 }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor=clamp(vMrv.y*(.9+.2*g2.b)+.05*(g1.b-.5),.03,1.0);",
      )
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor=vMrv.x;")
      .replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\n material.clearcoat=vMrv.z;",
      )
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\n if(still)normal=normalize(normal+gn*(.006+.075*vMrv.y*(1.0-vMrv.x*.55)));",
      );
  };
  return material;
}
