import * as THREE from "three";
import { rng } from "./random";

/** The desert repeats every TILE metres, so the horizon never runs out. */
export const TILE = 640;
/** The raked sand under the pointer repeats every RAKE metres and is masked to one patch. */
export const RAKE = 44;

const table = (() => {
  const r = rng(91), d = new Uint8Array(256 * 256);
  for (let i = 0; i < d.length; i++) d[i] = Math.floor(r() * 256);
  return d;
})();
const noiseTex = new THREE.DataTexture(table, 256, 256, THREE.RedFormat);
noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
noiseTex.needsUpdate = true;

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** One set of uniforms shared by every material, so the light changes everywhere at once. */
export const U = {
  uTime: { value: 0 },
  uSun: { value: v3(0, 1, 0) },
  uSunCol: { value: v3(1, 1, 1) },
  uZen: { value: v3() },
  uHor: { value: v3() },
  uGlow: { value: v3() },
  uGround: { value: v3() },
  uSand: { value: v3(0.6, 0.385, 0.24) },
  uFog: { value: 0.006 },
  uNight: { value: 0 },
  /** One soft lamp: a glowing screen, a lit room. Position, reach, colour. */
  uLamp: { value: new THREE.Vector4(0, -99, 0, 1) },
  uLampCol: { value: v3() },
  /** Which way the lamp faces. Zero shines all round. */
  uLampAim: { value: v3() },
  uRakeAt: { value: new THREE.Vector2(1e4, 1e4) },
  tNoise: { value: noiseTex as THREE.Texture },
  tHeight: { value: null as THREE.Texture | null },
  tRipple: { value: null as THREE.Texture | null },
  tRake: { value: null as THREE.Texture | null },
};

/* ------------------------------------------------ dunes, written twice: once for the graphics card, once for placing things */
export interface Flat { x: number; z: number; r: number; level: number }
export const flats: Flat[] = [];

const at = (x: number, y: number, per: number) => table[((((y % per) + per) % per) & 255) * 256 + ((((x % per) + per) % per) & 255)] / 255;
function vn(x: number, y: number, per: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = at(ix, iy, per), b = at(ix + 1, iy, per), c = at(ix, iy + 1, per), d = at(ix + 1, iy + 1, per);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
}
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dune = (f: number) => (f < 0.7 ? (f / 0.7) ** 2 * (1.7 - f) : ((1 - f) / 0.3) ** 1.35);
const fract = (x: number) => x - Math.floor(x);
export function rawHeight(x: number, z: number) {
  const u = x / TILE, v = z / TILE;
  const w1 = vn(u * 6, v * 6, 6), w2 = vn(u * 17 + 40, v * 17 + 40, 17), w3 = vn(u * 43 + 90, v * 43 + 90, 43), a = vn(u * 4 + 130, v * 4 + 130, 4);
  const p1 = 3 * u + 7 * v + 1.7 * (w1 - 0.5) + 0.5 * (w2 - 0.5) + 0.09 * (w3 - 0.5);
  const p2 = -6 * u + 19 * v + 2.2 * (w2 - 0.5) + 0.5 * (w3 - 0.5);
  return (3 + 13 * sstep(0.2, 0.8, a)) * dune(fract(p1)) + (0.2 + 1.5 * w1) * dune(fract(p2)) + 0.9 * (w2 - 0.5) + 0.3 * (w3 - 0.5);
}
export function height(x: number, z: number) {
  let h = rawHeight(x, z);
  for (const f of flats) {
    const dx = x - f.x - TILE * Math.round((x - f.x) / TILE), dz = z - f.z - TILE * Math.round((z - f.z) / TILE);
    const w = 1 - sstep(f.r, f.r * 2.1, Math.hypot(dx, dz));
    h += (f.level + (h - f.level) * 0.05 - h) * w;
  }
  return h;
}
export const NOISE = /* glsl */ `
uniform sampler2D tNoise;
float cell(vec2 i, float per) { return texelFetch(tNoise, ivec2(mod(i, per)), 0).r; }
float vn(vec2 p, float per) {
  vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(cell(i, per), cell(i + vec2(1, 0), per), u.x), mix(cell(i + vec2(0, 1), per), cell(i + 1., per), u.x), u.y);
}`;
export const heightGLSL = () => /* glsl */ `
${NOISE}
float dune(float f) { return f < .7 ? (f / .7) * (f / .7) * (1.7 - f) : pow((1. - f) / .3, 1.35); }
float rawHeight(vec2 p) {
  vec2 q = p / ${TILE}.;
  float w1 = vn(q * 6., 6.), w2 = vn(q * 17. + 40., 17.), w3 = vn(q * 43. + 90., 43.), a = vn(q * 4. + 130., 4.);
  float p1 = 3. * q.x + 7. * q.y + 1.7 * (w1 - .5) + .5 * (w2 - .5) + .09 * (w3 - .5);
  float p2 = -6. * q.x + 19. * q.y + 2.2 * (w2 - .5) + .5 * (w3 - .5);
  return (3. + 13. * smoothstep(.2, .8, a)) * dune(fract(p1)) + (.2 + 1.5 * w1) * dune(fract(p2)) + .9 * (w2 - .5) + .3 * (w3 - .5);
}
uniform vec4 uFlats[${flats.length}];
float height(vec2 p) {
  float h = rawHeight(p);
  for (int i = 0; i < ${flats.length}; i++) {
    vec2 d = p - uFlats[i].xy; d -= ${TILE}. * floor(d / ${TILE}. + .5);
    h = mix(h, uFlats[i].w + (h - uFlats[i].w) * .05, 1. - smoothstep(uFlats[i].z, uFlats[i].z * 2.1, length(d)));
  }
  return h;
}`;

/* ------------------------------------------------ air, light and what surfaces see around them */
export const AIR = /* glsl */ `
uniform vec3 uSun, uSunCol, uZen, uHor, uGlow, uGround, uSand, uLampCol, uLampAim;
uniform vec4 uLamp;
uniform float uFog, uNight, uTime;
uniform sampler2D tHeight, tRipple;
vec3 air(vec3 d) {
  float y = max(d.y, 0.), a = max(dot(d, uSun), 0.);
  vec3 c = mix(uHor, uZen, 1. - exp(-y * 4.2));
  return c + uGlow * (.11 * pow(a, 3.) + .42 * pow(a, 14.) + 1.3 * pow(a, 160.)) * exp(-y * 1.8);
}
vec3 around(vec3 n) {
  vec3 s = mix(uHor, uZen, .5) + uGlow * .16 * pow(max(dot(n, uSun) * .5 + .5, 0.), 2.);
  return mix(uGround, s, n.y * .5 + .5);
}
vec3 lamp(vec3 p, vec3 n) { vec3 l = uLamp.xyz - p; float d = length(l), aimed = dot(uLampAim, uLampAim); return uLampCol * mix(1., smoothstep(-.05, .45, dot(-l / d, uLampAim)), aimed) * max(dot(n, l / d) * .7 + .3, 0.) / (1. + pow(d / uLamp.w, 2.) * 3.); }
float ground(vec2 p) { return textureLod(tHeight, p / ${TILE}., 0.).x; }
vec3 haze(vec3 c, vec3 p, vec3 eye) {
  vec3 v = p - eye; float d = length(v); v /= d;
  float f = 1. - exp(-pow(d * uFog, 1.4));
  return mix(c, air(normalize(vec3(v.x, max(v.y, 0.) + .015, v.z))), f);
}
/** What a smooth surface reflects: the real dunes, the sky and the sun itself. */
vec3 mirrored(vec3 p, vec3 r) {
  float t = .5; bool hit = false;
  if (r.y < .35) for (int i = 0; i < 26; i++) {
    vec3 q = p + r * t; float d = q.y - ground(q.xz);
    if (d < .03) { hit = true; break; }
    t += max(d * .7, .12 + t * .035);
    if (t > 260.) break;
  }
  if (hit) {
    vec3 q = p + r * t; vec2 g = textureLod(tHeight, q.xz / ${TILE}., 0.).yz;
    vec3 n = normalize(vec3(-g.x, 1., -g.y));
    vec3 c = uSand * (uSunCol * max(dot(n, uSun), 0.) / 3.14 + around(n));
    return haze(c, q, p);
  }
  float a = dot(r, uSun);
  return air(r) + uSunCol * 60. * smoothstep(.99965, .9998, a);
}
vec3 reflected(vec3 r, float rough) {
  float w = .03 + rough * .7;
  vec3 low = mix(uGround, uHor, exp(min(r.y, 0.) * 7.));
  vec3 c = mix(low, air(vec3(r.x, max(r.y, 0.), r.z)), smoothstep(-w, w, r.y));
  return mix(c, around(r), rough * rough);
}`;

export const FULL = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export function pass(gl: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
  quad.material = m;
  gl.setRenderTarget(to);
  gl.render(quad, lens);
}
