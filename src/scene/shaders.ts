import { ShaderChunk } from "three";

import { likeSettled, quickShadowChoice, quickShadowShader, shareQuickMap } from "./quick-shadows";

// Changes to the built-in shaders of three.js 0.128. They depend on that exact version.
const chunks = ShaderChunk as unknown as Record<string, string>;

/**
 * Shadows that are sharp near the object and soft further away, as from a real softbox.
 * The shadow radius also selects cheaper filters: below -6 four samples, below 0 nine. They are for the small mirrored
 * picture on the floor. Devices without `SOFT_SHADOWS` have 16 samples instead, for the mirror and for moving pictures:
 * as cheap, with wider and smoother edges. What a device does not use is left out, because without a graphics card
 * every branch costs time, taken or not.
 */
const softShadow = `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 texel=vec2(1.0)/shadowMapSize;float turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),near=0.0,cnt=0.0;turn+=6.2832*fract(shadowBias*6180339.887);
  #ifndef SOFT_SHADOWS
  if(shadowRadius<0.0){
    vec2 uvp=shadowCoord.xy*shadowMapSize-.5,f0=fract(uvp),b0=(floor(uvp)+.5)*texel;shadow=0.0;
    for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){vec2 w=vec2(x<0?1.0-f0.x:x>1?f0.x:1.0,y<0?1.0-f0.y:y>1?f0.y:1.0);shadow+=w.x*w.y*texture2DCompare(shadowMap,b0+vec2(float(x),float(y))*texel,shadowCoord.z);}
    shadow=mix(.24,1.0,shadow/9.0);
  #else
  if(shadowRadius<-6.0){
    vec2 uvp=shadowCoord.xy*shadowMapSize-.5,f0=fract(uvp),b0=(floor(uvp)+.5)*texel;
    shadow=mix(mix(texture2DCompare(shadowMap,b0,shadowCoord.z),texture2DCompare(shadowMap,b0+vec2(texel.x,0.0),shadowCoord.z),f0.x),mix(texture2DCompare(shadowMap,b0+vec2(0.0,texel.y),shadowCoord.z),texture2DCompare(shadowMap,b0+texel,shadowCoord.z),f0.x),f0.y);
  }else if(shadowRadius<0.0){
    vec2 uvp=shadowCoord.xy*shadowMapSize+.5,f0=fract(uvp),b0=(floor(uvp)-.5)*texel;vec3 wx=vec3(1.0-f0.x,1.0,f0.x),wy=vec3(1.0-f0.y,1.0,f0.y);shadow=0.0;
    for(int y=0;y<3;y++)for(int x=0;x<3;x++)shadow+=wx[x]*wy[y]*texture2DCompare(shadowMap,b0+vec2(float(x-1),float(y-1))*texel,shadowCoord.z);
    shadow*=.25;shadow=mix(.24,1.0,shadow);
  #endif
  }else{
    for(int i=0;i<7;i++){float q=float(i),an=q*2.39996+turn;float dep=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(an),sin(an))*sqrt((q+.5)/7.0)*shadowRadius*texel));if(dep<shadowCoord.z){near+=dep;cnt+=1.0;}}
    if(cnt>0.0){
      float wide=clamp((shadowCoord.z-near/cnt)*9.0,.07,1.0)*shadowRadius;shadow=0.0;
      for(int i=0;i<12;i++){float q=float(i),an=q*2.39996+turn;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(an),sin(an))*sqrt((q+.5)/12.0)*wide*texel,shadowCoord.z);}
      shadow/=12.0;
    }
  }
 `;

const widenHighlights = `
#if defined( STANDARD ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
 vec2 ownRoughness=vec2(material.specularRoughness,0.0);
 bool quickPicture=QUICK(directionalLightShadows[0].shadowRadius);
 if(quickPicture)material.specularRoughness=spreadHighlight(material.specularRoughness);
 #ifdef CLEARCOAT
 ownRoughness.y=material.clearcoatRoughness;
 if(quickPicture)material.clearcoatRoughness=spreadHighlight(material.clearcoatRoughness);
 #endif
#endif
`;

/** The second light has no colour. Its shadow map tells how much of the surroundings a spot can see. */
const skyVisibility = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
 #ifdef STANDARD
 material.specularRoughness=ownRoughness.x;
 #ifdef CLEARCOAT
 material.clearcoatRoughness=ownRoughness.y;
 #endif
 #endif
 float reach;
 #ifdef SOFT_SHADOWS
 if(QUICK(directionalLightShadows[1].shadowRadius))reach=quickReach(vDirectionalShadowCoord[1].xyz+vec3(0.0,0.0,directionalLightShadows[1].shadowBias),inverseTransformDirection(geometry.normal,viewMatrix),-directionalLightShadows[1].shadowRadius-8.0);
 else
 #endif
 {
 float skyV=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]);
 if(directionalLightShadows[1].shadowRadius<0.0)skyV=mix(.5,.72,skyV);
 reach=mix(.62,skyV,smoothstep(-.12,.4,dot(geometry.normal,directionalLights[1].direction)));
 }
 float ambient=mix(.16,1.0,likeSettled(reach,directionalLightShadows[1].shadowRadius));
#else
 float ambient=1.0;
#endif
`;

const skyShade = `
#if defined( RE_IndirectDiffuse )
 irradiance*=ambient;iblIrradiance*=ambient;
#endif
#if defined( RE_IndirectSpecular )
 radiance*=mix(ambient,1.0,.25);clearcoatRadiance*=mix(ambient,1.0,.25);
#endif
`;

function replaced(text: string, ...changes: readonly (readonly [string, string])[]) {
  return changes.reduce((result, [from, to]) => {
    if (!result.includes(from)) throw new Error("The shadow shader is not the one of three.js 0.128");
    return result.replace(from, () => to);
  }, text);
}

let patched = false;

/** `soft`: moving pictures take their shadows from the map of `QuickMap`. The same for every scene of a visit. */
export function patchShaders(soft: boolean) {
  if (patched) return;
  patched = true;
  const shadows = chunks.shadowmap_pars_fragment ?? "";
  const start = shadows.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )");
  const end = shadows.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )");
  if (start < 0 || end < start) throw new Error("The shadow shader is not the one of three.js 0.128");
  chunks.shadowmap_pars_fragment = replaced(
    (soft ? "#if __VERSION__ >= 300\n#define SOFT_SHADOWS\n#endif\n" : "") +
      shadows.slice(0, start) +
      softShadow +
      shadows.slice(end),
    ["float getShadow(", `${quickShadowShader()}\nfloat settledShadow(`],
    ["vec2 cubeToUV(", `${quickShadowChoice}${likeSettled}\nvec2 cubeToUV(`],
  );
  // The second light has no colour, so its shadow is needed only below, in `skyVisibility`.
  chunks.lights_fragment_begin =
    widenHighlights +
    replaced(
      chunks.lights_fragment_begin ?? "",
      [
        "all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap",
        "UNROLLED_LOOP_INDEX < 1 && all( bvec2( directLight.visible, receiveShadow ) ) ? likeSettled( getShadow( directionalShadowMap",
      ],
      [
        "vDirectionalShadowCoord[ i ] ) : 1.0",
        "vDirectionalShadowCoord[ i ] ), directionalLightShadow.shadowRadius ) : 1.0",
      ],
    ) +
    skyVisibility;
  shareQuickMap();
  chunks.lights_fragment_end = skyShade + (chunks.lights_fragment_end ?? "");
}
