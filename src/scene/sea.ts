import * as THREE from "three";
import { Batch, canvasTex, glow, lerp, mesh, rng, sea, soak, solidOut } from "./kit";

const F = Math.PI / 2;
type V3 = [number, number, number];

/* ================================================= sea turtles */
/** Scutes seen from above: five down the spine, four each side, a ring of small ones at the rim. */
const shellTex = () =>
  canvasTex(512, 512, (g) => {
    g.fillStyle = "#f0c877";
    g.fillRect(0, 0, 512, 512);
    const scute = (pts: [number, number][], a: string, b: string) => {
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const R = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, R);
      gr.addColorStop(0, a); gr.addColorStop(1, b);
      g.save();
      g.beginPath();
      pts.forEach(([x, y]) => g.lineTo(cx + (x - cx) * 0.93, cy + (y - cy) * 0.93));
      g.closePath();
      g.fillStyle = gr; g.fill(); g.clip();
      g.strokeStyle = "rgba(255,214,120,.6)"; g.lineWidth = 4;
      for (let k = 0; k < 13; k++) { const t = (k / 13) * 6.283 + cx; g.beginPath(); g.moveTo(cx + Math.cos(t) * R * 0.25, cy + Math.sin(t) * R * 0.25); g.lineTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); g.stroke(); }
      g.restore();
    };
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * 6.283, b = ((k + 1) / 24) * 6.283, p = (t: number, r: number): [number, number] => [256 + Math.cos(t) * r, 256 + Math.sin(t) * r];
      scute([p(a, 206), p(b, 206), p(b, 262), p(a, 262)], "#a9682a", "#5b3a1c");
    }
    const spine = [40, 122, 210, 300, 388, 474];
    for (let k = 0; k < 5; k++) {
      const y0 = spine[k], y1 = spine[k + 1], m = (y0 + y1) / 2;
      scute([[214, y0], [298, y0], [330, m], [298, y1], [214, y1], [182, m]], "#c9812f", "#5a4a1c");
    }
    const side = [70, 160, 256, 350, 440];
    for (let k = 0; k < 4; k++) for (const q of [-1, 1]) {
      const y0 = side[k], y1 = side[k + 1], x = (d: number) => 256 + q * d;
      const edge = (y: number) => Math.sqrt(Math.max(0, 204 * 204 - (y - 256) ** 2));
      scute([[x(44), y0 + 4], [x(74), y0 + 44], [x(44), y1 + 4], [x(Math.max(60, edge(y1))), y1], [x(Math.max(60, edge(y0))), y0]], "#b8752c", "#4f4a1e");
    }
  });
const skinTex = () => {
  const t = canvasTex(256, 256, (g) => {
    const r = rng(6);
    g.fillStyle = "#f6e7ae";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cx = x * 32 + 16 + (y % 2) * 14 + (r() - 0.5) * 8, cy = y * 32 + 16 + (r() - 0.5) * 8, R = 12 + r() * 4;
      g.fillStyle = ["#4c7a45", "#3c6a48", "#5f8a45"][(r() * 3) | 0];
      for (const ox of [0, -256]) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + r() * 0.4; g.lineTo(cx + ox + Math.cos(a) * R, cy + Math.sin(a) * R); } g.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const flat = (g: THREE.BufferGeometry, k: number) => {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * k + 0.5, p.getZ(i) * k + 0.5);
  return g;
};
const bend = (g: THREE.BufferGeometry, f: (v: THREE.Vector3) => void) => {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
};
/** The outline of the shell: broad shoulders, narrow tail. */
const outline = (v: THREE.Vector3) => { v.x *= 0.98 - 0.3 * Math.pow(Math.max(0, -v.z), 1.6); v.z *= 1.22; };
const flipper = (len: number, wide: number, sweep: number) =>
  bend(new THREE.SphereGeometry(1, 18, 10).rotateZ(F), (v) => {
    const u = (v.x + 1) / 2, w = wide * (0.62 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.12)));
    v.set(u * len, v.y * 0.075 * (1.15 - u * 0.7), v.z * w * (1 - 0.35 * u) - sweep * u * u);
  });

let parts: ReturnType<typeof turtleParts> | null = null;
function turtleParts() {
  const o = { self: 1.1, tint: 0.28, light: 0.55 };
  const shell = soak(new THREE.MeshStandardMaterial({ map: shellTex(), roughness: 0.42, side: THREE.DoubleSide }), o);
  const skin = soak(new THREE.MeshStandardMaterial({ map: skinTex(), roughness: 0.6, side: THREE.DoubleSide }), o);
  const belly = soak(new THREE.MeshStandardMaterial({ color: "#f8e3a6", roughness: 0.7, side: THREE.DoubleSide }), o);
  const top = bend(new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, F), (v) => { outline(v); const ridge = Math.exp(-((v.x / 0.09) ** 2)) * 0.025; v.y = Math.pow(v.y, 0.85) * 0.46 + (v.y > 0.2 ? ridge : 0); });
  const p = top.attributes.position, uv = top.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + 0.5, p.getZ(i) / 2.46 + 0.5);
  const under = bend(new THREE.SphereGeometry(0.97, 28, 8, 0, Math.PI * 2, F, F), (v) => { outline(v); v.y *= 0.22; });
  const rim = bend(new THREE.TorusGeometry(1, 0.045, 8, 48).rotateX(F), outline);
  const head = flat(bend(new THREE.SphereGeometry(1, 22, 16), (v) => { const z = v.z; v.set(v.x * (0.27 - 0.06 * Math.max(0, z)), v.y * 0.25 - Math.max(0, z) ** 3 * 0.06, z * 0.38); }), 2.2);
  const neck = flat(new THREE.SphereGeometry(1, 16, 10).scale(0.25, 0.19, 0.42), 2.2);
  return { shell, skin, belly, top, under, rim, head, neck, front: flat(flipper(1.75, 0.36, 0.78), 1.5), back: flat(flipper(0.72, 0.28, 0.22), 1.5), eye: glow("#141018"), glint: glow("#ffffff"), beak: soak(new THREE.MeshStandardMaterial({ color: "#6a5a3a", roughness: 0.5 }), o) };
}

export interface Turtle { g: THREE.Group; swim(t: number, effort: number): void }
/** One metre-long turtle, nose towards +z. */
export function makeTurtle(): Turtle {
  const k = (parts ??= turtleParts());
  const g = new THREE.Group(), b = new THREE.Group();
  b.scale.setScalar(0.32);
  g.add(b);
  b.add(mesh(k.top, k.shell, 0, 0, 0, false), mesh(k.under, k.belly, 0, 0.01, 0, false), mesh(k.rim, k.beak, 0, 0, 0, false));
  const head = new THREE.Group();
  head.position.set(0, 0.03, 1.16);
  head.add(mesh(k.neck, k.skin, 0, -0.02, 0, false), mesh(k.head, k.skin, 0, 0.05, 0.44, false), mesh(new THREE.ConeGeometry(0.1, 0.16, 8).rotateX(F), k.beak, 0, 0.0, 0.83, false));
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.062, 12, 10), k.eye, s * 0.215, 0.12, 0.56, false), mesh(new THREE.SphereGeometry(0.02, 6, 6), k.glint, s * 0.262, 0.15, 0.59, false));
  b.add(head, mesh(new THREE.ConeGeometry(0.09, 0.3, 6).rotateX(-F), k.skin, 0, -0.03, -1.26, false));
  // both front flippers share one blade that is bent every frame
  const blade = k.front.clone(), rest = Float32Array.from(k.front.attributes.position.array);
  blade.setAttribute("position", new THREE.BufferAttribute(rest.slice(), 3));
  const fronts = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.66, 0, 0.66); a.scale.x = s; const m = mesh(blade, k.skin, 0, 0, 0, false); m.frustumCulled = false; a.add(m); b.add(a); return a; });
  const backs = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.42, -0.04, -0.98); a.scale.x = s; a.add(mesh(k.back, k.skin, 0, 0, 0, false)); b.add(a); return a; });
  return {
    g,
    swim(t, effort) {
      const w = t * 2.1, amp = 0.34 + effort * 0.22, p = blade.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = rest[i * 3], u = Math.max(0, x / 1.75);
        p.setY(i, rest[i * 3 + 1] + Math.sin(w - u * 1.35) * Math.pow(u, 1.35) * 1.75 * amp);
        p.setX(i, x * (1 - 0.1 * u * Math.abs(Math.sin(w - 0.6))));
      }
      p.needsUpdate = true;
      fronts.forEach((a) => { a.rotation.x = Math.cos(w) * 0.32; a.rotation.y = a.scale.x * (0.1 + Math.sin(w - 0.8) * 0.2); });
      backs.forEach((a, i) => { a.rotation.y = a.scale.x * (0.75 + Math.sin(w * 0.5 + i) * 0.16); a.rotation.z = Math.sin(w * 0.5 + i * 2) * 0.18; });
      head.rotation.y = Math.sin(t * 0.5) * 0.14;
      b.position.y = -Math.sin(w - 0.5) * 0.02 * (1 + effort);
      b.rotation.x = Math.cos(w - 0.5) * 0.035;
    },
  };
}

/* ================================================= the diver */
const wet = soak(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), { self: 0.9, tint: 0.35, light: 0.6 });
export function makeDiver() {
  const g = new THREE.Group(), b = new THREE.Group(), q = new Batch();
  b.scale.setScalar(0.4);
  g.add(b);
  const suit = "#1c2d3f", trim = "#ff6a3c", gold = "#ffd23e";
  q.geo(new THREE.CapsuleGeometry(0.2, 0.5, 6, 16).scale(1.15, 1, 0.85), suit, [0, 0, 0.1], [F, 0, 0]);
  q.geo(new THREE.CapsuleGeometry(0.205, 0.1, 6, 16).scale(1.15, 1, 0.86), trim, [0, 0, 0.24], [F, 0, 0]);
  q.ball(0.16, suit, 0, 0.05, 0.72).ball(0.12, "#f0b48a", 0, 0.03, 0.78);
  // mask, regulator, hose
  q.soft(0.25, 0.14, 0.1, trim, 0, 0.0, 0.86, 0.04).soft(0.2, 0.1, 0.05, "#bff4ff", 0, 0.02, 0.905, 0.03).soft(0.11, 0.08, 0.08, "#10161c", 0, -0.09, 0.88, 0.03);
  q.tube([[0.05, -0.05, 0.88], [0.24, -0.04, 0.76], [0.22, 0.14, 0.55], [0.06, 0.27, 0.46]], 0.018, "#10161c", 16);
  // tank
  q.geo(new THREE.CapsuleGeometry(0.115, 0.56, 6, 16), gold, [0, 0.29, 0.08], [F, 0, 0]).cyl(0.04, 0.04, 0.1, "#dfe7ea", 0, 0.24, 0.48, [F, 0, 0]);
  for (const z of [-0.08, 0.24]) q.torus(0.125, 0.014, "#10161c", 0, 0.29, z);
  // one arm ahead with the torch, one relaxed
  q.tube([[0.2, 0, 0.42], [0.36, -0.12, 0.62], [0.26, -0.12, 0.98]], 0.06, suit, 10).ball(0.065, trim, 0.26, -0.12, 1.0, 10).cyl(0.045, 0.035, 0.18, gold, 0.26, -0.21, 1.08, [F, 0, 0]);
  q.tube([[-0.2, 0, 0.42], [-0.38, -0.08, 0.2], [-0.34, -0.1, -0.12]], 0.06, suit, 10).ball(0.065, trim, -0.34, -0.1, -0.14, 10);
  q.build(b, wet);
  const legs = [-1, 1].map((s) => {
    const l = new THREE.Group(), c = new THREE.Group(), lb = new Batch(), cb = new Batch();
    lb.tube([[0, 0, 0], [0, -0.01, -0.44]], 0.085, suit, 4);
    lb.build(l, wet);
    cb.tube([[0, 0, 0], [0, 0, -0.42]], 0.066, suit, 4).torus(0.068, 0.018, trim, 0, 0, -0.3);
    const fin = new THREE.BoxGeometry(0.26, 0.022, 0.62, 2, 1, 5).translate(0, 0, -0.31);
    bend(fin, (v) => { const u = -v.z / 0.62; v.x *= 0.5 + u * 0.75; v.y -= u * u * 0.06; });
    cb.geo(fin, gold, [0, -0.01, -0.42]);
    cb.build(c, wet);
    c.position.z = -0.43;
    l.add(c);
    l.position.set(s * 0.11, 0, -0.3);
    b.add(l);
    return { l, c };
  });
  const beam = new THREE.MeshBasicMaterial({ color: "#fff2b8", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, alphaMap: canvasTex(4, 64, (c) => { const gr = c.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); c.fillStyle = gr; c.fillRect(0, 0, 4, 64); }, false) });
  b.add(mesh(new THREE.ConeGeometry(0.62, 3, 24, 1, true).translate(0, -1.5, 0).rotateX(-F), beam, 0.26, -0.12, 1.17, false));
  return {
    g,
    swim(t: number, deep: number) {
      legs.forEach(({ l, c }, i) => { const a = t * 3.2 + i * Math.PI; l.rotation.x = Math.sin(a) * 0.3; c.rotation.x = Math.sin(a - 0.9) * 0.34 - 0.08; });
      b.rotation.z = Math.sin(t * 0.7) * 0.1;
      beam.opacity = deep * 0.42;
    },
  };
}

/* ================================================= fish */
const fishGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const b = new Batch(), h = new THREE.Group();
    b.geo(new THREE.SphereGeometry(1, 8, 6).scale(0.1, 0.26, 0.44), "#ffffff", [0, 0, 0]);
    b.geo(new THREE.ConeGeometry(0.24, 0.3, 4).scale(0.18, 1, 1).rotateX(F), "#ffffff", [0, 0, -0.5]);
    b.geo(new THREE.ConeGeometry(0.2, 0.26, 4).scale(0.12, 1, 1.5), "#ffffff", [0, 0.24, -0.06]).geo(new THREE.ConeGeometry(0.15, 0.2, 4).scale(0.12, 1, 1.3).rotateX(Math.PI), "#ffffff", [0, -0.22, -0.1]);
    b.geo(new THREE.SphereGeometry(1, 6, 4).scale(0.105, 0.16, 0.05), "#33303f", [0, 0.02, 0.27]);
    b.build(h);
    g = (h.children[0] as THREE.Mesh).geometry;
    return g;
  };
})();
interface School { n: number; colors: string[]; size: number; y: number; at: (u: number, i: number, t: number) => V3; speed: number }
export function makeSchools(level: number) {
  const mat = soak(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), { self: 1.3, tint: 0.4, light: 0.5 });
  const j = rng(88), jit = Array.from({ length: 200 }, () => [j(), j(), j(), j()]);
  const loop = (cx: number, y: number, cz: number, rx: number, rz: number, fat: number) => (u: number, i: number, t: number): V3 => {
    const a = u * Math.PI * 2, q = jit[i];
    return [cx + Math.cos(a) * (rx + (q[0] - 0.5) * fat), y + (q[1] - 0.5) * fat * 0.8 + Math.sin(a * 2 + q[2] * 3) * 0.3 + Math.sin(t * 0.8 + i) * 0.08, cz + Math.sin(a) * (rz + (q[3] - 0.5) * fat)];
  };
  const stream = (y: number, z: number, dir: number, fat: number) => (u: number, i: number): V3 => { const q = jit[i]; return [dir * lerp(-30, 30, u), y + (q[1] - 0.5) * fat + Math.sin(u * 16) * 0.8, z + (q[3] - 0.5) * fat]; };
  const list: School[] = [
    { n: 44, colors: ["#ff8a3c", "#ff6f61", "#ffa94d"], size: 0.42, y: 20.6, at: loop(-9.4, 20.5, -1, 2.0, 2.4, 1.6), speed: 0.05 },
    { n: 20, colors: ["#ffd61f", "#ffe15a"], size: 0.72, y: 20.3, at: loop(0, 20.2, -1.5, 12.5, 5.5, 2.4), speed: 0.018 },
    { n: 60, colors: ["#4fd8ff", "#2fa8ff", "#9df0ff"], size: 0.5, y: 16.3, at: stream(16.3, -7, 1, 2.6), speed: 0.022 },
    { n: 26, colors: ["#ffd61f", "#ffe15a"], size: 0.66, y: 12.4, at: loop(9.8, 12.3, -2, 2.4, 2.2, 1.8), speed: 0.045 },
    { n: 50, colors: ["#ff7a4a", "#ffa94d", "#ff5d7a"], size: 0.44, y: 8.6, at: loop(-9.6, 8.5, -1.5, 2.4, 2, 1.8), speed: 0.05 },
    { n: 40, colors: ["#c9f7ff", "#8fe8ff"], size: 0.46, y: 4.6, at: stream(4.9, -6, -1, 2), speed: 0.02 },
  ];
  const group = new THREE.Group(), m4 = new THREE.Matrix4(), c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), qx = new THREE.Quaternion(), wag = new THREE.Quaternion(), sc = new THREE.Vector3(), one = new THREE.Matrix4();
  const meshes = list.map((s) => { const im = new THREE.InstancedMesh(fishGeo(), mat, s.n); for (let i = 0; i < s.n; i++) im.setColorAt(i, c.set(s.colors[i % s.colors.length])); im.frustumCulled = false; group.add(im); return im; });
  return {
    group,
    tick(t: number, lo: number, hi: number, part: (v: THREE.Vector3, pad: number) => void) {
      list.forEach((s, k) => {
        const im = meshes[k];
        im.visible = s.y > lo - 2 && s.y < hi + 2;
        if (!im.visible) return;
        for (let i = 0; i < s.n; i++) {
          const spread = s.at === list[1].at ? 0.4 : 0.62, u = (((t * s.speed + (i / s.n) * spread + jit[i][2] * 0.05) % 1) + 1) % 1;
          a.set(...s.at(u, i, t)); b.set(...s.at((u + 0.004) % 1, i, t));
          part(a, 0.02); part(b, 0.02);
          a.y = Math.min(a.y, level - 0.5); b.y = Math.min(b.y, level - 0.5);
          qx.setFromRotationMatrix(one.lookAt(b, a, up));
          wag.setFromAxisAngle(up, Math.sin(t * 9 + i * 1.7) * 0.2);
          m4.compose(a, qx.multiply(wag), sc.setScalar(s.size * (0.8 + jit[i][0] * 0.4)));
          im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      });
    },
  };
}

/* ================================================= coral */
export const CORAL = ["#ff5d7a", "#ff9a3c", "#ffd23e", "#ff7fb8", "#c77dff", "#3ad6b8", "#ff6f4a"];
type Grow = (b: Batch, x: number, y: number, z: number, s: number, c: string, r: () => number) => void;
const branch: Grow = (b, x, y, z, s, c, r) => {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + r(), o = (0.25 + r() * 0.3) * s, h = (0.55 + r() * 0.5) * s, mx = x + Math.cos(a) * o * 0.5, mz = z + Math.sin(a) * o * 0.5, ex = x + Math.cos(a) * o, ez = z + Math.sin(a) * o;
    b.tube([[x, y, z], [mx, y + h * 0.5, mz], [ex, y + h, ez]], 0.055 * s, c, 3, 4).ball(0.06 * s, "#fff2dc", ex, y + h, ez, 4);
    b.tube([[mx, y + h * 0.5, mz], [mx + Math.cos(a + 1) * 0.2 * s, y + h * 0.85, mz + Math.sin(a + 1) * 0.2 * s]], 0.042 * s, c, 1, 4).ball(0.048 * s, "#fff2dc", mx + Math.cos(a + 1) * 0.2 * s, y + h * 0.85, mz + Math.sin(a + 1) * 0.2 * s, 4);
  }
};
const fan: Grow = (b, x, y, z, s, c) => {
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.24, L = (1.25 - Math.abs(i) * 0.07) * s, ex = x + Math.sin(a) * L, ey = y + Math.cos(a) * L;
    b.tube([[x, y, z], [x + Math.sin(a * 0.6) * L * 0.5, y + Math.cos(a * 0.6) * L * 0.5, z], [ex, ey, z + 0.04]], 0.026 * s, c, 3, 3);
  }
  for (let k = 1; k <= 5; k++) { const R = k * 0.23 * s, p: V3[] = []; for (let i = -4; i <= 4; i++) p.push([x + Math.sin(i * 0.2 * (0.7 + k * 0.06)) * R, y + Math.cos(i * 0.2 * (0.7 + k * 0.06)) * R, z + 0.02]); b.tube(p, 0.016 * s, c, 6, 3); }
};
const brain: Grow = (b, x, y, z, s, c, r) => {
  const seed = r() * 9, g = new THREE.SphereGeometry(0.42 * s, 14, 9);
  bend(g, (v) => { const n = 1 + 0.05 * Math.sin((v.x * 26) / s + seed + Math.sin((v.y * 17) / s) * 2) * Math.cos((v.z * 21) / s); v.multiplyScalar(n); v.y *= 0.75; });
  b.geo(g, c, [x, y + 0.16 * s, z]);
};
const pipes: Grow = (b, x, y, z, s, c, r) => {
  for (let i = 0; i < 6; i++) { const a = i * 1.05, h = (0.4 + r() * 0.6) * s, px = x + Math.cos(a) * 0.2 * s, pz = z + Math.sin(a) * 0.2 * s; b.cyl(0.12 * s, 0.07 * s, h, c, px, y, pz, undefined, 7).cyl(0.085 * s, 0.085 * s, 0.012, "#3a1c44", px, y + h, pz, undefined, 7); }
};
const table: Grow = (b, x, y, z, s, c, r) => {
  b.cyl(0.1 * s, 0.16 * s, 0.4 * s, c, x, y, z, undefined, 8).cyl(0.75 * s, 0.35 * s, 0.13 * s, c, x, y + 0.38 * s, z, [0.08, 0, 0.06], 14);
  for (let i = 0; i < 10; i++) { const a = i * 2.4, o = Math.sqrt(i / 10) * 0.66 * s; b.cyl(0.025 * s, 0.045 * s, 0.12 * s, "#fff0d8", x + Math.cos(a) * o, y + 0.5 * s, z + Math.sin(a) * o + (r() - 0.5) * 0.05, undefined, 4); }
};
const GROWS = [branch, brain, fan, pipes, branch, table];
/** A small garden: a few kinds growing together. */
export function garden(b: Batch, x: number, y: number, z: number, s: number, seed: number, n = 4, spread = 0.7) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) GROWS[(r() * GROWS.length) | 0](b, x + (r() - 0.5) * spread * 2 * s, y, z + (r() - 0.5) * spread * s * 0.8, s * (0.6 + r() * 0.6), CORAL[(r() * CORAL.length) | 0], r);
}
/** A reef tower, drawn as one flat shape far away or with coral on it close by. */
export function pinnacle(b: Batch, x: number, z: number, h: number, w: number, c: string, seed: number, dressed = false) {
  const r = rng(seed), p = r() * 9;
  const g = new THREE.SphereGeometry(1, 20, 14);
  bend(g, (v) => { const n = 1 + 0.16 * Math.sin(v.y * 7 + p) + 0.12 * Math.sin(v.x * 6 + v.z * 5 + p) + 0.06 * Math.sin(v.y * 19 + v.x * 11); v.set(v.x * w * n * (1.15 - 0.35 * v.y), v.y * h * 0.5, v.z * w * 0.7 * n); });
  b.geo(g, c, [x, h * 0.42, z]);
  const n = dressed ? 12 : 9;
  for (let i = 0; i < n; i++) {
    const u = r(), y = h * (0.3 + 0.62 * u), rad = w * (0.95 - 0.55 * u * u), a = dressed ? r() * 3.1 : r() * 6.283;
    GROWS[(r() * GROWS.length) | 0](b, x + Math.cos(a) * rad * 0.85, y, z + Math.sin(a) * rad * 0.6, w * (0.3 + r() * 0.3) * (dressed ? 1 : 1.5), dressed ? CORAL[(r() * CORAL.length) | 0] : c, r);
  }
}

/* ================================================= the surface, and what floats on it */
export function makeSurface() {
  const u = { uTime: sea.time, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color("#ffffff") }, uShine: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true,
    vertexShader: /* glsl */ `uniform float uTime; varying vec2 vP; varying float vH, vE;
      void main() { vec3 p = position; vE = 1. - uv.y;
        vH = sin(p.x * .55 + uTime * 1.1) * .5 + sin(p.x * 1.3 - uTime * .8 + p.z * .9) * .3 + sin(p.z * 1.1 + uTime * 1.4) * .3;
        p.y += vH * .13; vP = p.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */ `uniform float uTime, uShine; uniform vec3 uA, uB; varying vec2 vP; varying float vH, vE;
      void main() {
        float a = sin(vP.x * 1.7 + uTime * .9 + sin(vP.y * 1.9 + uTime)), b = sin(vP.y * 2.3 - uTime * 1.2 + sin(vP.x * 1.1 - uTime * .6) * 1.6);
        float web = pow(1. - abs(a * .5 + b * .5), 7.);
        float edge = smoothstep(.985, 1., vE);
        vec3 c = mix(uA, uB, clamp(web * .75 * uShine + vH * .1 + edge * .8, 0., 1.));
        gl_FragColor = vec4(c, mix(.0, .94, smoothstep(0., .9, vE)));
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(150, 44, 110, 18).rotateX(-F).translate(0, 0, -22), m);
  p.frustumCulled = false;
  p.renderOrder = 2;
  return { mesh: p, u };
}

export function makeBoat() {
  const g = new THREE.Group(), b = new Batch();
  const L = 2.9;
  const lift = (x: number) => Math.pow(Math.abs(x) / L, 2.3) * (x > 0 ? 1.0 : 0.75);
  const hull = (scale: number, y0: number, c: string, cut: number) => {
    const h = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, F, cut);
    bend(h, (v) => { const x = v.x * L * scale; v.set(x, v.y * 0.78 * scale + lift(x) + y0, v.z * 0.82 * scale * (1 - Math.pow(Math.abs(v.x), 5) * 0.4)); });
    b.geo(h, c);
  };
  hull(1, 0.62, "#8a4a24", F);
  hull(1.012, 0.62, "#fff3da", 0.24);
  hull(1.018, 0.62, "#0f8f86", 0.1);
  b.box(4.4, 0.05, 1.3, "#c98a50", -0.1, 0.44, 0);
  // shade, mast, lateen sail
  for (const x of [-1.7, -0.2]) for (const z of [-0.5, 0.5]) b.cyl(0.03, 0.03, 1.15, "#6d3216", x, 0.45, z, undefined, 6);
  for (let i = 0; i < 6; i++) b.box(0.32, 0.05, 1.35, i % 2 ? "#fff1dc" : "#ff6f4a", -1.75 + i * 0.32, 1.58, 0);
  b.cyl(0.04, 0.06, 3.5, "#6d3216", 0.75, 0.45, 0, [0, 0, -0.12], 8).tube([[-0.9, 1.9, 0.05], [0.9, 3.3, 0.05], [2.7, 4.1, 0.05]], 0.035, "#6d3216", 8);
  const sail = new THREE.BufferGeometry(), sp: number[] = [], N = 10, bow = (u: number, w: number) => Math.sin(u * Math.PI) * Math.sin(w * Math.PI) * 0.45;
  const P = (u: number, w: number): V3 => { const ax = lerp(-0.9, 2.7, u), ay = lerp(1.95, 4.05, u) + Math.sin(u * Math.PI) * 0.28; return [lerp(ax, 1.9, w * (0.4 + 0.6 * u) * 0.8), lerp(ay, 1.0, w * u), 0.08 + bow(u, w)]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const q = [P(i / N, k / N), P((i + 1) / N, k / N), P((i + 1) / N, (k + 1) / N), P(i / N, (k + 1) / N)]; sp.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
  sail.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  sail.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((sp.length / 3) * 2).fill(0), 2));
  sail.computeVertexNormals();
  b.geo(sail, "#fff4dc");
  // the diver-down flag, spare tanks, ladder
  b.cyl(0.022, 0.022, 1.5, "#dfe7ea", -2.35, 1.0, 0, undefined, 6).box(0.72, 0.46, 0.02, "#e2233a", -2.0, 2.02, 0).box(0.84, 0.1, 0.03, "#ffffff", -2.0, 2.2, 0, [0, 0, -0.56]);
  for (let i = 0; i < 4; i++) b.geo(new THREE.CapsuleGeometry(0.08, 0.32, 4, 10), ["#ffd23e", "#ff6a3c"][i % 2], [0.2 + i * 0.2, 0.74, 0.4]);
  for (const x of [-1.05, -0.8]) b.box(0.03, 1.3, 0.03, "#dfe7ea", x, -0.5, 0.92);
  for (let i = 0; i < 4; i++) b.box(0.26, 0.03, 0.03, "#dfe7ea", -0.925, -0.4 + i * 0.28, 0.92);
  b.build(g, solidOut);
  const lamp = glow("#ffcf7a", 1);
  g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), lamp, -1, 1.44, 0.2, false));
  return { g, lamp };
}

/** Jeddah on the horizon, with its fountain. */
export function makeShore() {
  const g = new THREE.Group(), b = new Batch(), r = rng(31), far = new THREE.MeshBasicMaterial({ color: "#fff" }), spray = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.85 });
  let x = -46;
  while (x < 46) {
    const w = 1.2 + r() * 2.4, h = 0.6 + r() * 2.2;
    b.box(w, h, 0.4, "#fff", x + w / 2, 0, 0);
    if (r() > 0.8) b.box(0.4, h + 2.6, 0.4, "#fff", x + w / 2, 0, 0).box(0.62, 0.16, 0.6, "#fff", x + w / 2, h + 1.5, 0).geo(new THREE.ConeGeometry(0.24, 0.7, 6), "#fff", [x + w / 2, h + 2.9, 0]);
    if (r() > 0.75) b.ball(w * 0.36, "#fff", x + w / 2, h, 0, 14);
    x += w + r() * 0.5;
  }
  b.build(g, far);
  const f = new THREE.Shape();
  f.moveTo(-0.12, 0).quadraticCurveTo(-0.16, 4.6, -0.5, 6.2).quadraticCurveTo(-0.1, 7.5, 0.25, 7.1).quadraticCurveTo(1.5, 6.4, 1.7, 4.4).quadraticCurveTo(0.9, 5.6, 0.32, 5.0).quadraticCurveTo(0.14, 3, 0.14, 0);
  const jet = mesh(new THREE.ShapeGeometry(f, 14), spray, -8.4, 0, 0.5, false);
  g.add(jet);
  return { g, far, jet };
}

/* ================================================= light, bubbles, glow */
export function makeRays(level: number) {
  const g = new THREE.Group();
  const tex = canvasTex(64, 256, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(0.5, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, 64, 256);
    c.globalCompositeOperation = "destination-in";
    const h = c.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, "rgba(0,0,0,0)"); h.addColorStop(0.5, "#000"); h.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = h; c.fillRect(0, 0, 64, 256);
  });
  const mats: THREE.MeshBasicMaterial[] = [];
  ([[-17, -9, 3.6], [-11, -6, 2.2], [-3, -12, 4], [9, -7, 2.6], [14, -10, 4.2], [20, -8, 2.4], [-8.5, 3.6, 1.6], [8.6, 3.4, 1.8]] as V3[]).forEach(([x, z, w]) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: "#dffcff" });
    const p = mesh(new THREE.PlaneGeometry(w, 26).translate(0, -13, 0), m, x, level, z, false);
    p.rotation.z = 0.3;
    p.renderOrder = 3;
    g.add(p);
    mats.push(m);
  });
  return { g, tick(t: number, k: number) { g.visible = k > 0.01; mats.forEach((m, i) => (m.opacity = k * (0.3 + 0.16 * Math.sin(t * 0.5 + i * 2.3)) * (i > 5 ? 0.45 : 1))); } };
}

const ringTex = () => canvasTex(64, 64, (c) => {
  const gr = c.createRadialGradient(32, 32, 12, 32, 32, 30);
  gr.addColorStop(0, "rgba(255,255,255,.12)"); gr.addColorStop(0.75, "rgba(255,255,255,.4)"); gr.addColorStop(0.93, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = gr; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.ellipse(23, 21, 6, 4, -0.7, 0, 7); c.fill();
});
const dotTex = () => canvasTex(32, 32, (c) => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "#fff"); gr.addColorStop(0.35, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });

export function makeBubbles(level: number) {
  const g = new THREE.Group(), tex = ringTex(), r = rng(5);
  const cloud = (n: number, m: THREE.PointsMaterial) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(geo, m); p.frustumCulled = false; p.renderOrder = 4; g.add(p); return p; };
  const pm = (size: number, map: THREE.Texture, color: string, o: THREE.PointsMaterialParameters = {}) => new THREE.PointsMaterial({ size, map, color, transparent: true, depthWrite: false, ...o });
  const N = 90, base = Array.from({ length: N }, () => [(r() - 0.5) * 34, r(), -5 + r() * 9, 0.5 + r()]);
  const rise = cloud(N, pm(0.2, tex, "#f2feff"));
  const M = 36, trail = cloud(M, pm(0.3, tex, "#ffffff")), born = Array.from({ length: M }, () => ({ t: -99, p: new THREE.Vector3(), s: 0 }));
  const K = 240, seeds = Array.from({ length: K }, () => [r(), r(), r(), r() * 6.28]);
  const glowM = pm(0.16, dotTex(), "#7dffe0", { blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }), plankton = cloud(K, glowM);
  let next = 0, slot = 0;
  return {
    g,
    tick(t: number, cy: number, H: number, aspect: number, deep: number, mouth: THREE.Vector3 | null, size: number) {
      const a = rise.geometry.attributes.position as THREE.BufferAttribute, span = H * 1.2;
      base.forEach(([x, u, z, v], i) => { const y = cy - span / 2 + ((u * span + t * v * 0.9) % span); a.setXYZ(i, (x / 34) * Math.min(34, H * aspect * 1.3) + Math.sin(t * 1.3 + i) * 0.12, y > level - 0.15 ? -99 : y, z); });
      a.needsUpdate = true;
      // the diver breathes out every few seconds
      if (mouth && (t % 3.4) < 1.1 && t > next) { next = t + 0.055; const b = born[slot++ % M]; b.t = t; b.s = r(); b.p.copy(mouth); }
      const q = trail.geometry.attributes.position as THREE.BufferAttribute;
      born.forEach((b, i) => { const e = t - b.t, y = b.p.y + e * size * (1.1 + b.s * 0.5); if (e < 0 || e > 3.2 || y > level - 0.1) q.setXYZ(i, 0, -99, 0); else q.setXYZ(i, b.p.x + Math.sin(e * 4 + b.s * 9) * 0.05 * size * (1 + e), y, b.p.z + (b.s - 0.5) * 0.2 * size); });
      q.needsUpdate = true;
      (trail.material as THREE.PointsMaterial).size = 0.11 * size;
      glowM.opacity = deep;
      plankton.visible = deep > 0.02;
      if (plankton.visible) {
        const p = plankton.geometry.attributes.position as THREE.BufferAttribute, W = Math.min(60, H * aspect * 1.3), h = H * 1.15;
        seeds.forEach(([x, y, z, o], i) => { const py = cy - h / 2 + (((y * h - cy) % h) + h) % h + Math.sin(t * 0.4 + o) * 0.3; p.setXYZ(i, (x - 0.5) * W + Math.sin(t * 0.3 + o) * 0.4, py > level - 0.3 || Math.sin(t * 0.9 + o * 5) < -0.35 ? -99 : py, -9 + z * 14); });
        p.needsUpdate = true;
        glowM.size = 0.028 * H;
      }
    },
  };
}

export function makeJellies() {
  const g = new THREE.Group(), r = rng(44);
  const cols = ["#ff8ad0", "#8fd8ff", "#c79bff", "#ffb98a"];
  const list = ([[-13, 9.2, -5, 1.1], [14, 7, -4, 1.4], [-15.5, 4.4, -7, 1.6], [11.5, 11.6, -6, 0.9], [17, 3.6, -8, 1.2], [-11.5, 13, -8, 0.8], [-19, 8, -9, 1.3], [20, 12, -10, 1.1]] as [number, number, number, number][]).map(([x, y, z, s], i) => {
    const c = cols[i % 4], o = new THREE.Group();
    const bell = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), core = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const dome = new THREE.SphereGeometry(0.6, 24, 10, 0, Math.PI * 2, 0, F * 1.12), top = mesh(dome, bell, 0, 0, 0, false);
    top.add(mesh(new THREE.SphereGeometry(0.34, 16, 8, 0, Math.PI * 2, 0, F).scale(1, 0.8, 1), core, 0, 0.08, 0, false));
    const tb = new Batch(), arms = new THREE.Group();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283, R = 0.46, L = 1.2 + r() * 1.1; tb.tube([[Math.cos(a) * R, 0, Math.sin(a) * R], [Math.cos(a + 0.4) * R * 0.8, -L * 0.35, Math.sin(a + 0.4) * R * 0.8], [Math.cos(a - 0.3) * R * 0.9, -L * 0.7, Math.sin(a - 0.3) * R * 0.9], [Math.cos(a + 0.5) * R * 0.6, -L, Math.sin(a + 0.5) * R * 0.6]], 0.02, c, 10); }
    tb.build(arms, bell);
    o.add(top, arms);
    o.scale.setScalar(s);
    g.add(o);
    return { o, top, arms, bell, core, x, y, z, i };
  });
  return {
    g,
    tick(t: number, k: number, part: (v: THREE.Vector3, pad: number) => void) {
      g.visible = k > 0.02;
      if (!g.visible) return;
      list.forEach((j) => {
        const p = Math.sin(t * 1.4 + j.i * 1.9);
        j.top.scale.set(1 + p * 0.1, 1 - p * 0.16, 1 + p * 0.1);
        j.arms.scale.set(1 + p * 0.08, 1 + p * 0.12, 1 + p * 0.08);
        j.o.position.set(j.x + Math.sin(t * 0.13 + j.i) * 1.1, j.y + Math.sin(t * 0.3 + j.i * 2) * 0.7 - p * 0.08, j.z);
        part(j.o.position, 0.09);
        j.o.rotation.z = Math.sin(t * 0.4 + j.i) * 0.14;
        j.bell.opacity = k * 0.5; j.core.opacity = k * 0.6;
      });
    },
  };
}

/** Seagrass, what green turtles graze on. It sways in the vertex shader. */
export function makeGrass() {
  const r = rng(9), n = 520;
  const blade = new THREE.PlaneGeometry(0.09, 1, 1, 5).translate(0, 0.5, 0);
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.8 });
  soak(m, { self: 0.5, tint: 0.6, light: 0.8 });
  const first = m.onBeforeCompile;
  m.onBeforeCompile = (sh, ren) => { first.call(m, sh, ren); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat gx = instanceMatrix[3].x; transformed.x += sin(uTime * 1.2 + gx * 1.3 + position.y * 1.6) * .22 * position.y * position.y; transformed.x *= 1. ;"); };
  m.customProgramCacheKey = () => "grass";
  const im = new THREE.InstancedMesh(blade, m, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, x = s * (8 + Math.pow(r(), 1.4) * 16), z = -3 + r() * 9;
    im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, r() * 3), new THREE.Vector3(1, 0.7 + r() * 1.3, 1)));
    im.setColorAt(i, c.set(["#4fae5a", "#7cc65a", "#2f8f63"][i % 3]));
  }
  im.frustumCulled = false;
  return im;
}
