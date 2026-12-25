import * as THREE from "three";
import { AIR, U } from "./glsl";

export interface Look {
  color?: THREE.ColorRepresentation;
  rough?: number;
  metal?: number;
  /** Trace true reflections of the dunes instead of a soft guess. For mirrors, glass and polish. */
  mirror?: boolean;
  /** How uneven the surface is, 0 to 1: cast concrete is high, polished steel is near zero. */
  wear?: number;
  /** How far up the sand has settled on it, in metres. */
  dust?: number;
  opacity?: number;
  side?: THREE.Side;
  glow?: THREE.ColorRepresentation;
  glowPower?: number;
  map?: THREE.Texture;
  glowMap?: THREE.Texture;
  uniforms?: Record<string, THREE.IUniform>;
  /** Extra shader code: declarations, the vertex stage, and the surface before it is lit. */
  head?: string;
  vertex?: string;
  surface?: string;
}

/** three's physical material, with the light of this desert put in place of an environment picture. */
export function surface(l: Look) {
  const m = new THREE.MeshStandardMaterial({
    color: l.color ?? 0xffffff, roughness: l.rough ?? 0.6, metalness: l.metal ?? 0, side: l.side ?? THREE.FrontSide,
    transparent: l.opacity !== undefined, opacity: l.opacity ?? 1, depthWrite: l.opacity === undefined,
    emissive: l.glow ?? (l.glowMap ? 0xffffff : 0x000000), emissiveIntensity: l.glowPower ?? 1, map: l.map ?? null, emissiveMap: l.glowMap ?? null,
  });
  // materials that share their shader code share one program, which keeps loading short
  const key = [l.mirror, l.head, l.vertex, l.surface].join("|");
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uWear: { value: l.wear ?? 0.25 }, uDust: { value: l.dust ?? 0.35 } }, l.uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vO;\n${l.head ?? ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvO = position;\n${l.vertex ?? ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 wp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vW = (modelMatrix * wp).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vO; uniform float uWear, uDust;\n${AIR}\n${l.head ?? ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec3 wn = abs(normalize(cross(dFdx(vW), dFdy(vW))));
        vec2 suv = wn.y > .6 ? vW.xz : (wn.x > wn.z ? vW.zy : vW.xy);
        float broad = texture2D(tRipple, suv * .031).a, fine = texture2D(tRipple, suv * .37).a;
        diffuseColor.rgb *= 1. + uWear * ((broad - .5) * .7 + (fine - .5) * .45);
        roughnessFactor = clamp(roughnessFactor + uWear * (broad - .5) * .5, .012, 1.);
        ${l.surface ?? ""}
        float above = vW.y - ground(vW.xz);
        float settled = smoothstep(uDust, 0., above + (broad - .5) * uDust * 1.6) * step(.001, uDust);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSand, settled);
        diffuseColor.a = mix(diffuseColor.a, 1., settled);
        roughnessFactor = mix(roughnessFactor, 1., settled); metalnessFactor *= 1. - settled;`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        vec3 Nw = inverseTransformDirection(geometryNormal, viewMatrix);
        vec3 Rw = reflect(normalize(vW - cameraPosition), Nw);
        float tucked = mix(.4, 1., smoothstep(0., 1.8, above));
        irradiance += PI * around(Nw) * tucked + lamp(vW, Nw);
        radiance += ${l.mirror ? "mirrored(vW + Nw * .02, Rw)" : "reflected(Rw, material.roughness) * tucked"};`)
      .replace("#include <fog_fragment>", "gl_FragColor.rgb = haze(gl_FragColor.rgb, vW, cameraPosition);");
  };
  return m;
}
