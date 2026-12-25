import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { AIR, U } from "../glsl";
import { surface, type Look } from "../material";
import { rng } from "../random";

export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const concrete = (o: Look = {}) => surface({ color: 0xb8aa98, rough: 0.88, wear: 0.95, dust: 0.7, ...o });
export const steel = (o: Look = {}) => surface({ color: 0xa3a6a8, rough: 0.34, metal: 0.95, wear: 0.35, dust: 0.3, ...o });
export const black = (o: Look = {}) => surface({ color: 0x141618, rough: 0.42, metal: 0.55, wear: 0.4, dust: 0.3, ...o });

/** A block with softly broken edges, because nothing real has a perfectly sharp corner. */
export function block(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.04) {
  const b = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)) : new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
}
export function rod(r0: number, r1: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, sides = 32) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, sides), m);
  b.position.set(x, y, z);
  return b;
}
/** The same block many times over. */
export function many(geo: THREE.BufferGeometry, m: THREE.Material, n: number) {
  const b = new THREE.InstancedMesh(geo, m, n); b.frustumCulled = false;
  return b;
}

/** Points of light that run along curves, moved entirely on the graphics card. */
export function flow(curves: THREE.Curve<THREE.Vector3>[], n: number, o: { colors: THREE.Color[]; size: number; spread: number; speed: number; power?: number; flare?: number }) {
  const S = 96, data = new Float32Array(S * curves.length * 4), v = new THREE.Vector3();
  curves.forEach((c, k) => { for (let i = 0; i < S; i++) { c.getPointAt(i / (S - 1), v); data.set([v.x, v.y, v.z, 1], (k * S + i) * 4); } });
  const tex = new THREE.DataTexture(data, S, curves.length, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const r = rng(77 + n), pos = new Float32Array(n * 3), info = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = i % curves.length, a = r() * 6.283, q = Math.sqrt(r()), y = r() * 2 - 1;
    pos.set([Math.cos(a) * q, y * q, Math.sin(a) * q], i * 3); info.set([k, r(), 0.75 + r() * 0.5], i * 3);
    const c = o.colors[k % o.colors.length], b = 0.5 + r() * 0.8; col.set([c.r * b, c.g * b, c.b * b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("info", new THREE.BufferAttribute(info, 3)); g.setAttribute("tint", new THREE.BufferAttribute(col, 3));
  const u = { tCurve: { value: tex }, uPx: { value: 800 }, uK: { value: 1 }, uSize: { value: o.size }, uSpread: { value: o.spread }, uFlare: { value: o.flare ?? 0 }, uSpeed: { value: o.speed }, uTime: U.uTime };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 info, tint; varying vec3 vC; uniform sampler2D tCurve; uniform float uPx, uK, uSize, uSpread, uFlare, uSpeed, uTime;
      void main() {
        float a = fract(info.y + uTime * uSpeed * info.z), f = a * ${S - 1}.; int i = int(f), k = int(info.x);
        vec3 p = mix(texelFetch(tCurve, ivec2(i, k), 0).xyz, texelFetch(tCurve, ivec2(min(i + 1, ${S - 1}), k), 0).xyz, fract(f));
        p += position * uSpread * (1. + uFlare * a * a);
        vC = tint * uK * smoothstep(0., .06, a) * smoothstep(1., .9, a);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        float s = uSize * uPx * projectionMatrix[1][1] * .5 / gl_Position.w; vC *= min(1., s / 1.6); gl_PointSize = clamp(s, 1.6, 22.);
      }`,
    fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * (exp(-r * r * 5.) + .8 * smoothstep(.45, .1, r)) * step(r, 1.) * ${(o.power ?? 3).toFixed(2)}, 1.); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 10;
  return { mesh: p, u };
}

/** A sheet of light in dusty air, such as a projector beam. */
export const dustyLight = (fragment: string, uniforms: Record<string, THREE.IUniform> = {}) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...uniforms }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vP, vO, vN; void main() { vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `varying vec3 vP, vO, vN; ${AIR}\n${fragment}`,
});

/** A picture that arrives later: dark glass until then. */
export function picture(src: string, crop?: [number, number, number, number]) {
  const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (crop) { t.repeat.set(crop[2], crop[3]); t.offset.set(crop[0], 1 - crop[1] - crop[3]); }
  const c = document.createElement("canvas"); c.width = c.height = 2; t.image = c; t.needsUpdate = true;
  const img = new Image(); img.onload = () => { t.dispose(); t.image = img; t.needsUpdate = true; }; img.src = src;
  return t;
}
/** Lit glass that shows a picture, with the desert reflected on top. */
export const screen = (map: THREE.Texture, power = 1.2) => surface({ color: 0x050608, rough: 0.08, wear: 0.05, dust: 0, mirror: true, glowMap: map, glowPower: power });

/** Close a tube at its end with a ring, so the wall thickness shows. */
export function hollow(curve: THREE.Curve<THREE.Vector3>, outer: number, wall: number, skin: THREE.Material, inside: THREE.Material, seg = 120) {
  const g = new THREE.Group(), end = curve.getPointAt(1), dir = curve.getTangentAt(1);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, outer, 48), skin));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, outer - wall, 40), inside));
  const ring = new THREE.Mesh(new THREE.RingGeometry(outer - wall, outer, 64), inside);
  ring.position.copy(end); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); g.add(ring);
  return g;
}
export { surface };
