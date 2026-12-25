import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { rng } from "../random";
import { many, smooth, surface } from "./kit";
import type { Builder } from "./index";

/** A price chart standing in the desert: brass for a rise, basalt for a fall, a pane of light where a gap is still open. Prices are made up. */
export const candles: Builder = ({ group, ground }) => {
  // the first candles set the price but are not built: that side belongs to the words
  const N = 34, FIRST = 9, STEP = 1.32, r = rng(23), M = new THREE.Matrix4();
  const list: { x: number; z: number; o: number; c: number; h: number; l: number }[] = [];
  let p = 3.2;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1), aim = 3.1 + 5.6 * smooth(k * 1.1) + Math.sin(k * 11) * 1.5 - (k > 0.72 ? (k - 0.72) * 5 : 0), jump = i === 12 || i === 23 ? 1.5 : 0, o = p + jump * 0.75, c = Math.max(1.6, o + (aim - o) * 0.55 + (r() - 0.5) * 3.2 + jump);
    const x = (i - (N - 1) / 2) * STEP, z = Math.sin(k * Math.PI) * -5 + 1.5;
    const S = (v: number) => 1.2 + (v - 1.6) * 1.55;
    list.push({ x, z, o: S(o), c: S(c), h: S(Math.max(o, c)) + 0.3 + r() * 1.3, l: Math.max(0.9, Math.min(o, c) - 0.25 - r() * 0.9) });
    p = c;
  }
  const body = new RoundedBoxGeometry(1, 1, 1, 1, 0.02);
  const lit = (m: THREE.MeshStandardMaterial) => { const c = m.onBeforeCompile; m.onBeforeCompile = (s, g) => { c.call(m, s, g); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aGlow;"); }; return m; };
  const o = { head: "varying float vG;", vertex: "vG = aGlow;", dust: 0 };
  // brushed grain runs across the brass
  const brass = lit(surface({ ...o, color: 0xc98d45, rough: 0.3, metal: 1, wear: 0.3, surface: `roughnessFactor += (texture2D(tRipple, vec2(vW.x * .02, vW.y * 2.1)).a - .5) * .35; totalEmissiveRadiance += vec3(1., .52, .18) * vG * 2.6;` }));
  const stone = lit(surface({ ...o, color: 0x17181b, rough: 0.24, wear: 0.7, surface: `totalEmissiveRadiance += vec3(.32, .5, 1.) * vG * .55;` }));
  const up = list.map((c, i) => ({ c, i })).filter(({ c, i }) => i >= FIRST && c.c >= c.o), dn = list.map((c, i) => ({ c, i })).filter(({ c, i }) => i >= FIRST && c.c < c.o);
  const make = (set: typeof up, m: THREE.Material) => {
    const g = body.clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(set.length), 1); g.setAttribute("aGlow", a);
    const b = many(g, m, set.length); group.add(b);
    return { set, a, b };
  };
  const A = make(up, brass), B = make(dn, stone);
  const wick = many(new THREE.CylinderGeometry(0.055, 0.055, 1, 12), surface({ color: 0x55504a, rough: 0.4, metal: 0.9, wear: 0.3, dust: 0.3 }), N - FIRST);
  list.slice(FIRST).forEach((c, i) => { const y0 = ground(c.x, c.z) - 0.6; wick.setMatrixAt(i, M.compose(new THREE.Vector3(c.x, (y0 + c.h) / 2, c.z), new THREE.Quaternion(), new THREE.Vector3(1, c.h - y0, 1))); });
  group.add(wick);
  /* open gaps */
  const pane = surface({ color: 0xffa95a, rough: 0.05, wear: 0, dust: 0, opacity: 0.2, glow: 0xff8a34, glowPower: 0.55, side: THREE.DoubleSide, surface: `vec2 ed = abs(vO.xy) * 2.; float rim = smoothstep(.93, 1., max(ed.x, ed.y)); diffuseColor.a = .16 + rim * .5; totalEmissiveRadiance *= 1. + rim * 3.;` });
  for (const i of [12, 23]) {
    const a = list[i - 1], b = list[i], c = list[Math.min(N - 1, i + 5)], lo = Math.max(a.o, a.c), hi = Math.max(lo + 0.7, Math.min(b.o, b.c)), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), pane);
    m.position.set((a.x + c.x) / 2, (lo + hi) / 2, (a.z + c.z) / 2); m.rotation.y = -Math.atan2(c.z - a.z, c.x - a.x); m.scale.set(c.x - a.x, hi - lo, 1.25); m.userData.shadow = false; group.add(m);
  }
  const heat = new Float32Array(N), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), inv = new THREE.Matrix4(), o3 = new THREE.Vector3(), d3 = new THREE.Vector3();
  return {
    update({ p, t, dt, ray, active }) {
      inv.copy(group.matrixWorld).invert(); o3.copy(ray.origin).applyMatrix4(inv); d3.copy(ray.direction).transformDirection(inv);
      const grow = smooth((p + 0.75) / 0.7);
      for (const { set, a, b } of [A, B]) {
        set.forEach(({ c, i }, n) => {
          const k = (c.z - o3.z) / d3.z, near = Math.abs(o3.x + d3.x * k - c.x), y = o3.y + d3.y * k;
          const want = active * Math.exp(-((near / 1.5) ** 2)) * (y > -1 && y < 14 ? 1 : 0);
          heat[i] += (want - heat[i]) * Math.min(1, dt * (want > heat[i] ? 9 : 2.2));
          const g = smooth(grow * 1.7 - (i / N) * 0.7), lo = Math.min(c.o, c.c), hi = Math.max(c.o, c.c, lo + 0.18), pulse = Math.exp(-((((t * 0.13) % 1.4) * N - i) ** 2) / 5) * 0.35;
          b.setMatrixAt(n, M.compose(v.set(c.x, (lo + hi) / 2 * g - (1 - g) * 1.5, c.z), q, s.set(0.94 + heat[i] * 0.12, (hi - lo) * (0.2 + 0.8 * g), 0.94 + heat[i] * 0.12)));
          a.setX(n, heat[i] + pulse);
        });
        a.needsUpdate = b.instanceMatrix.needsUpdate = true;
      }
    },
  };
};
