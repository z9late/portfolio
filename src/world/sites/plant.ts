import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { rng } from "../random";
import { black, block, concrete, many, mix, rod, smooth, steel, surface } from "./kit";
import type { Builder } from "./index";

/** The plant as a walk-in model: low walls, six machines running, three bays waiting. The layout is invented. */
export const plant: Builder = ({ group }) => {
  const wall = concrete({ color: 0xcabda9 }), floor = concrete({ color: 0xa79c8d, rough: 0.55, dust: 0.05, wear: 0.8 }), metal = steel(), dark = black();
  const g = new THREE.Group(); g.position.y = 0.1; group.add(g);
  g.add(block(29, 0.8, 19, floor, 0, -0.16, 0, 0.03));
  const T = 0.42, H = 1.5, y = 0.24 + H / 2;
  // outside walls with a loading opening, and one inside wall
  g.add(block(29, H, T, wall, 0, y, -9.3), block(T, H, 19, wall, -14.3, y, 0), block(18, H * 0.62, T, wall, -5.3, 0.24 + H * 0.31, 9.3), block(5.6, H * 0.62, T, wall, 11.5, 0.24 + H * 0.31, 9.3));
  g.add(block(T, H, 8, wall, 14.3, y, -5.3), block(T, H, 4, wall, 14.3, y, 7.3), block(T, H * 0.8, 5.2, wall, 6.6, 0.24 + H * 0.4, -6.5), block(T, H * 0.8, 4.2, wall, 6.6, 0.24 + H * 0.4, 1.2));
  for (let i = 0; i < 5; i++) for (const z of [-9.3, 9.3]) g.add(block(0.62, H + 0.9, 0.62, wall, -14.1 + i * 7.05, y + 0.45, z));

  /* six blow-moulding machines */
  const hot = surface({ color: 0x3a1c0c, rough: 0.3, wear: 0.1, dust: 0, glow: 0xff7a2a, glowPower: 7 });
  const jaws: { a: THREE.Object3D; b: THREE.Object3D; hot: THREE.Object3D; k: number }[] = [];
  const cells = Array.from({ length: 9 }, (_, i) => [-11 + (i % 3) * 5.7, -6.2 + Math.floor(i / 3) * 5.9] as const);
  cells.slice(0, 6).forEach(([x, z], k) => {
    const m = new THREE.Group(); m.position.set(x, 0.24, z); g.add(m);
    m.add(block(3.6, 0.55, 1.8, dark, 0, 0.28, 0), block(0.5, 1.75, 1.5, metal, -1.45, 1.4, 0), block(0.5, 1.75, 1.5, metal, 1.45, 1.4, 0));
    for (const [yy, zz] of [[0.85, 0.55], [0.85, -0.55], [1.95, 0.55], [1.95, -0.55]]) { const t = rod(0.07, 0.07, 2.9, metal, 0, yy, zz, 14); t.rotation.z = Math.PI / 2; m.add(t); }
    const a = block(0.34, 1.35, 1.35, metal, -0.6, 1.4, 0), b = block(0.34, 1.35, 1.35, metal, 0.6, 1.4, 0), p = rod(0.12, 0.16, 1.1, hot, 0, 1.45, 0, 20);
    m.add(a, b, p, block(1.5, 0.42, 0.9, dark, 0, 2.55, 0));
    const barrel = rod(0.21, 0.21, 2.1, metal, 0, 2.62, -1.1, 24); barrel.rotation.x = Math.PI / 2; m.add(barrel);
    m.add(rod(0.62, 0.16, 0.8, metal, 0, 3.15, -1.75, 28), block(0.16, 0.5, 0.42, dark, 1.95, 1.25, 0.8));
    jaws.push({ a, b, hot: p, k });
  });
  /* three bays kept free, marked in light */
  const line = surface({ color: 0x222222, rough: 0.5, wear: 0, dust: 0, glow: 0xffb35c, glowPower: 3.4 });
  cells.slice(6).forEach(([x, z]) => {
    for (const [w, d, ox, oz] of [[3.8, 0.06, 0, 1], [3.8, 0.06, 0, -1], [0.06, 2, -1.9, 0], [0.06, 2, 1.9, 0]]) g.add(block(w, 0.05, d, line, x + ox, 0.27, z + oz, 0));
    for (const [ox, oz] of [[-1.9, 1], [1.9, 1], [-1.9, -1], [1.9, -1]]) g.add(rod(0.03, 0.03, 2, line, x + ox, 1.25, z + oz, 8));
  });

  /* belts, and what comes off them */
  const belt = black({ color: 0x23272a, rough: 0.8, metal: 0.1 });
  const rows = [-6.2 + 1.75, -0.3 + 1.75];
  rows.forEach((z) => { g.add(block(17.6, 0.1, 0.62, belt, -3, 0.78, z), block(17.7, 0.12, 0.05, metal, -3, 0.8, z + 0.36), block(17.7, 0.12, 0.05, metal, -3, 0.8, z - 0.36)); for (let i = 0; i < 9; i++) g.add(block(0.09, 0.5, 0.6, metal, -11.4 + i * 2.1, 0.5, z, 0)); });
  const shape = new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.145, 0.03], [0.145, 0.3], [0.12, 0.38], [0.055, 0.44], [0.055, 0.52], [0, 0.52]].map(([a, b]) => new THREE.Vector2(a, b)), 18);
  const N = 72, bottles = many(shape, surface({ color: 0xf2efe8, rough: 0.28, wear: 0.05, dust: 0 }), N); g.add(bottles);
  /* racks */
  const r = rng(4), box = new RoundedBoxGeometry(0.92, 0.66, 0.9, 1, 0.03), stock = many(box, surface({ color: 0xffffff, rough: 0.9, wear: 0.5, dust: 0 }), 4 * 3 * 6), M = new THREE.Matrix4();
  let n = 0;
  for (let row = 0; row < 4; row++) {
    const z = -7.9 + row * 2.5;
    for (let lv = 0; lv < 3; lv++) {
      g.add(block(6.4, 0.07, 1, metal, 10.5, 0.5 + lv * 0.95, z, 0));
      for (let c = 0; c < 6; c++) { const on = r() > 0.16; stock.setMatrixAt(n, M.makeTranslation(7.95 + c * 1.02, on ? 0.88 + lv * 0.95 : -5, z)); stock.setColorAt(n++, new THREE.Color().setHSL(0.075 + r() * 0.02, 0.32, 0.4 + r() * 0.2)); }
    }
    for (const x of [7.35, 10.5, 13.65]) for (const d of [-0.48, 0.48]) g.add(block(0.08, 2.9, 0.08, metal, x, 1.6, z + d, 0));
  }
  g.add(stock);
  /* the forklift route, drawn on the floor */
  const route = new THREE.CatmullRomCurve3([[10.6, 0.27, 9.6], [10.6, 0.27, 4.6], [5.2, 0.27, 4.2], [4.8, 0.27, 7.4], [-12.6, 0.27, 7.6]].map(([a, b, c]) => new THREE.Vector3(a, b, c)), false, "catmullrom", 0.12);
  const dash = many(new THREE.BoxGeometry(0.62, 0.03, 0.1), surface({ color: 0xffb35c, rough: 0.8, wear: 0.2, dust: 0, glow: 0xff9a3c, glowPower: 0.9 }), 34); g.add(dash);
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(1, 0, 0), e = new THREE.Euler();
  return {
    update({ t }) {
      for (const j of jaws) {
        const c = (t * 0.22 + j.k * 0.37) % 1, shut = smooth(c / 0.16) * (1 - smooth((c - 0.6) / 0.14));
        j.a.position.x = -mix(0.95, 0.24, shut); j.b.position.x = mix(0.95, 0.24, shut);
        const drop = smooth((c - 0.78) / 0.22); j.hot.scale.y = c < 0.78 ? mix(1, 0.7, smooth((c - 0.6) / 0.18)) : Math.max(0.05, drop); j.hot.position.y = 2 - j.hot.scale.y * 0.55;
      }
      for (let i = 0; i < N; i++) {
        const a = (t * 0.03 + i / N) % 1, z = rows[i % 2];
        bottles.setMatrixAt(i, M.compose(v.set(-11.7 + a * 17.4, 0.83, z), q.setFromEuler(e.set(0, i, 0)), one));
      }
      bottles.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 34; i++) { const a = (i / 34 + t * 0.012) % 1; route.getPointAt(a, v); dash.setMatrixAt(i, M.compose(v, q.setFromUnitVectors(X, route.getTangentAt(a)), one)); }
      dash.instanceMatrix.needsUpdate = true;
    },
  };
};
