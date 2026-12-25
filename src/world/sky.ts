import * as THREE from "three";
import { AIR, U } from "./glsl";

/** One moment of the day. Colours are written as seen, strengths are separate. */
export interface Moment {
  sun: THREE.Vector3; // colour x strength
  zenith: THREE.Vector3; horizon: THREE.Vector3; glow: THREE.Vector3;
  fog: number; night: number; exposure: number;
}
const c = (hex: string, k = 1) => { const x = new THREE.Color(hex); return new THREE.Vector3(x.r, x.g, x.b).multiplyScalar(k); };
export const DAY = {
  first:   { sun: c("#ffb27c", 5.4), zenith: c("#35598a", .7),  horizon: c("#dcae98", .82), glow: c("#ff9450", 1.5),  fog: .005,  night: 0,   exposure: 1 },
  early:   { sun: c("#ffc997", 6.6), zenith: c("#34639c", .74), horizon: c("#d3bba8", .85), glow: c("#ffad6a", .95),  fog: .0042, night: 0,   exposure: .92 },
  morning: { sun: c("#ffdfba", 7.4), zenith: c("#2c62a4", .74), horizon: c("#bcc5cb", .85), glow: c("#ffd3a2", .55),  fog: .0034, night: 0,   exposure: .84 },
  late:    { sun: c("#ffcd98", 7),   zenith: c("#33619a", .68), horizon: c("#cfb59f", .82), glow: c("#ffab62", .9),   fog: .004,  night: 0,   exposure: .94 },
  gold:    { sun: c("#ffb273", 6.4), zenith: c("#3a568e", .6),  horizon: c("#d3a489", .78), glow: c("#ff8a42", 1.4),  fog: .0048, night: 0,   exposure: 1 },
  ember:   { sun: c("#ff9152", 5),   zenith: c("#344579", .46), horizon: c("#b87f74", .62), glow: c("#ff7434", 1.7),  fog: .0052, night: .1,  exposure: 1.06 },
  dusk:    { sun: c("#c4acd6", 1.2), zenith: c("#22366e", .34), horizon: c("#75759f", .42), glow: c("#ee8a66", .62),   fog: .005,  night: .4,  exposure: 1.3 },
  blue:    { sun: c("#a9c0f2", 1.9), zenith: c("#14264f", .24), horizon: c("#4a638f", .32), glow: c("#7f95cc", .2),   fog: .0044, night: .75, exposure: 1.6 },
  night:   { sun: c("#a9bdee", .95), zenith: c("#0a1430", .15), horizon: c("#263a64", .24), glow: c("#6f86c4", .12),  fog: .0036, night: 1,   exposure: 1.7 },
} satisfies Record<string, Moment>;
export type Hour = keyof typeof DAY;

const flat = new THREE.Vector3();
/** Blend two moments and hand the result to every material. */
export function setSky(a: Moment, b: Moment, k: number, dir: THREE.Vector3, light: THREE.DirectionalLight) {
  U.uSun.value.copy(dir);
  U.uSunCol.value.lerpVectors(a.sun, b.sun, k);
  U.uZen.value.lerpVectors(a.zenith, b.zenith, k);
  U.uHor.value.lerpVectors(a.horizon, b.horizon, k);
  U.uGlow.value.lerpVectors(a.glow, b.glow, k);
  U.uFog.value = a.fog + (b.fog - a.fog) * k;
  U.uNight.value = a.night + (b.night - a.night) * k;
  // light bouncing up from the sand
  flat.copy(U.uHor.value).lerp(U.uZen.value, 0.55).addScaledVector(U.uSunCol.value, (Math.max(0.05, dir.y) * 0.8) / Math.PI);
  U.uGround.value.copy(flat).multiply(U.uSand.value);
  const s = U.uSunCol.value, m = Math.max(s.x, s.y, s.z);
  light.color.setRGB(s.x / m, s.y / m, s.z / m); light.intensity = m;
  return a.exposure + (b.exposure - a.exposure) * k;
}

export function dome() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: U as unknown as Record<string, THREE.IUniform>,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${AIR}
      float h1(vec3 p) { p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float stars(vec3 d, float k, float cut) {
        vec3 q = d * k, i = floor(q), f = fract(q) - .5; float n = h1(i); if (n < cut) return 0.;
        vec3 o = (vec3(h1(i + 7.), h1(i + 13.), h1(i + 29.)) - .5) * .6;
        float tw = .75 + .25 * sin(uTime * (1. + 3. * h1(i + 3.)) + n * 90.);
        return smoothstep(.17, .02, length(f - o)) * (.08 + pow((n - cut) / (1. - cut), 4.)) * tw;
      }
      void main() {
        vec3 d = normalize(vD); vec3 c = air(d);
        float a = dot(d, uSun);
        if (uNight < .4) c += uSunCol * 26. * smoothstep(.99988, .99994, a) * smoothstep(-.004, .004, d.y);
        // thin high cloud, lit from the side of the sun
        if (d.y > .01) {
          vec2 q = d.xz / (d.y + .16);
          float n = texture2D(tRipple, vec2(q.x * .05 + uTime * .0004, q.y * .15)).a, n2 = texture2D(tRipple, q * vec2(.21, .37) + 7.).a;
          float cl = smoothstep(.5, .78, n * .72 + n2 * .34) * smoothstep(.02, .2, d.y);
          vec3 lit = uHor * .9 + uGlow * (.12 + .7 * pow(max(a, 0.), 5.)) + uSunCol * .035;
          c = mix(c, lit, cl * .55 * (1. - uNight * .985));
        }
        if (uNight > .02 && d.y > -.02) {
          float band = exp(-pow(dot(d, normalize(vec3(.62, .38, -.69))) * 4.8, 2.));
          float dustv = texture2D(tRipple, d.xy * .8 + d.z * .3).a, d2 = texture2D(tRipple, d.zy * 2.3 + d.x + 3.).a, d3 = texture2D(tRipple, d.xy * 6.1 - d.z * 2.).a;
          float cloud = smoothstep(.3, .75, dustv * .5 + d2 * .35 + d3 * .22), lane = smoothstep(.5, .62, texture2D(tRipple, d.xz * .9 + d.y * 1.7).a * .75 + d3 * .3) * exp(-pow(dot(d, normalize(vec3(.62, .38, -.69))) * 11., 2.));
          float s = stars(d, 105., .95 - band * .05) * 1.5 + stars(d, 230., .93 - band * .1) * .5 + stars(d, 44., .985) * 3.4;
          float up = smoothstep(-.01, .28, d.y);
          c += uNight * up * (s * vec3(.95, .97, 1.08) + band * vec3(.14, .125, .16) * cloud * (1. - lane * .8));
        }
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m);
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  return mesh;
}
