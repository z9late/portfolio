import * as THREE from "three";
import { rng } from "./random";
import { between, damp, ease, lights, stand, type Place, type Studio, type View } from "./studio";

/* The Factory. A white architect's model of an invented bottle plant that really runs: bottles move, forklifts drive,
   the sun goes round. The roof lifts off to show the machines and what each one is doing, and then night falls. */
const BLUE = 0x1238e0, UP = new THREE.Vector3(0, 1, 0);
type Row = [number, number, number, number, number, number, number?, number?];

export interface Plant extends Place { view(o: { s: number }): View; tip(): { x: number; y: number; text: string } | null; dark: boolean }

export function plant(studio: Studio): Plant {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 260), gl = studio.gl, r = rng(7), day = new THREE.Color(0xe6e8ea), night = new THREE.Color(0x1c2333), sky = new THREE.Color(); scene.background = sky;
  scene.environment = lights(gl, 0xf4f8ff, 0x9aa2ab, 0.6, [[-0.6, 1, 0.5, 18, 12, 0xffffff, 2.2], [1, 0.4, -0.5, 6, 18, 0xdce9ff, 1.8]], 256);
  const sun = new THREE.DirectionalLight(0xfff3e2, 3); sun.castShadow = true; sun.shadow.autoUpdate = false; sun.shadow.mapSize.setScalar(studio.high ? 3072 : 1536); sun.shadow.radius = 0.17; sun.shadow.bias = -0.0011; sun.shadow.normalBias = 0.025; Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 17, bottom: -17, near: 4, far: 80 }); scene.add(sun, sun.target);

  const white = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f3, roughness: 0.62, clearcoat: 0.08 }), blue = new THREE.MeshPhysicalMaterial({ color: BLUE, roughness: 0.35, clearcoat: 0.5 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xa9bccb, roughness: 0.12, transparent: true, opacity: 0.32, depthWrite: false, emissive: 0xffc678, emissiveIntensity: 0 });
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), tube = new THREE.CylinderGeometry(0.5, 0.5, 1, 28).translate(0, 0.5, 0), cone = new THREE.CylinderGeometry(0.5, 0.12, 1, 28).translate(0, 0.5, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  /** Many blocks in one go: x, y, z, width, height, depth, turn, shade. */
  const many = (geo: THREE.BufferGeometry, rows: Row[], mat: THREE.Material, into: THREE.Object3D = scene) => { const m = new THREE.InstancedMesh(geo, mat, rows.length), k = new THREE.Color(); rows.forEach(([x, y, z, w, h, d, a = 0, s = 1], i) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, a), S.set(w, h, d))); m.setColorAt(i, k.setScalar(s)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; into.add(m); return m; };

  /* the base, with the plan drawn into it */
  const W = 34, H = 23, OZ = 2.2, c = document.createElement("canvas"); c.width = 2720; c.height = 1840; const g = c.getContext("2d")!, px = c.width / W, X = (x: number) => (x + W / 2) * px, Z = (z: number) => (z - OZ + H / 2) * px;
  g.fillStyle = "#eef0f0"; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = "rgba(40,60,90,.13)"; g.lineWidth = 1.5; for (let i = 0; i <= W; i++) { g.beginPath(); g.moveTo(i * px, 0); g.lineTo(i * px, c.height); g.stroke(); } for (let i = 0; i <= H; i++) { g.beginPath(); g.moveTo(0, i * px); g.lineTo(c.width, i * px); g.stroke(); }
  g.fillStyle = "#d3d7da"; g.fillRect(X(9.2), Z(-7), 4.6 * px, 13 * px); g.fillRect(X(-17), Z(5), W * px, 1.9 * px); g.strokeStyle = "#fff"; g.lineWidth = 6; g.setLineDash([42, 34]); g.beginPath(); g.moveTo(0, Z(5.95)); g.lineTo(c.width, Z(5.95)); g.moveTo(X(11.6), Z(-7)); g.lineTo(X(11.6), Z(5)); g.stroke(); g.setLineDash([]);
  g.strokeStyle = g.fillStyle = "#1238e0"; g.lineWidth = 4; const rule = (x0: number, z0: number, x1: number, z1: number, n: number) => { g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); for (let i = 0; i <= n; i++) { const x = X(x0 + ((x1 - x0) * i) / n), z = Z(z0 + ((z1 - z0) * i) / n), v = z0 === z1; g.moveTo(x - (v ? 0 : 14), z - (v ? 14 : 0)); g.lineTo(x + (v ? 0 : 14), z + (v ? 14 : 0)); } g.stroke(); }; rule(-8, 4.5, 8, 4.5, 9); rule(-8, -6.4, 8, -6.4, 9); rule(8.55, -4, 8.55, 4, 4);
  const plan = new THREE.CanvasTexture(c); plan.colorSpace = THREE.SRGBColorSpace; plan.anisotropy = 8;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plan, roughness: 0.7 })); top.position.set(0, 0.002, OZ); top.receiveShadow = true; const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.9, H).translate(0, -0.45, OZ), white); slab.receiveShadow = slab.castShadow = true; const table = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdadddf, roughness: 0.8 })); table.position.y = -0.9; table.receiveShadow = true; scene.add(top, slab, table);

  /* the hall: 9 bays with a saw-tooth roof */
  const walls: Row[] = [[0, 0, -4, 16.2, 3, 0.14], [-8, 0, 0, 0.14, 3, 8], [0, 0, 4, 16.2, 0.5, 0.14], [0, 2.72, 4, 16.2, 0.28, 0.16], [8, 0, 2.6, 0.14, 3, 2.8], [8, 0, -3, 0.14, 3, 2], [8, 2.2, 0, 0.14, 0.8, 4]];
  for (let i = 0; i <= 9; i++) walls.push([-8 + (i * 16) / 9, 0, 4, 0.16, 2.8, 0.2]); for (let i = 0; i < 27; i++) walls.push([-7.7 + i * 0.593, 0.5, 4, 0.035, 2.25, 0.06]); for (let i = 0; i < 40; i++) walls.push([-7.9 + i * 0.405, 0, -4.1, 0.05, 3, 0.08]);
  many(unit, walls, white); const pane = new THREE.Mesh(new THREE.BoxGeometry(16, 2.25, 0.03).translate(0, 1.62, 4), glass); scene.add(pane);
  const roof: THREE.Group[] = []; for (let i = 0; i < 9; i++) {
    const w = 16 / 9, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w - 0.03, 0); s.lineTo(w - 0.03, 0.12); s.lineTo(0.1, 1.05); s.lineTo(0, 1.05); const b = new THREE.Group(), body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 8.3, bevelEnabled: false }).translate(0, 0, -4.15), white); body.castShadow = body.receiveShadow = true; const win = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 7.9).translate(-0.02, 0.56, 0), glass); b.add(body, win);
    many(unit, Array.from({ length: 11 }, (_, k) => [-0.03, 0.16, -3.95 + k * 0.79, 0.05, 0.82, 0.05] as Row), white, b); many(unit, [[w * 0.55, 0.45, -2.2 + (i % 3) * 1.7, 0.46, 0.34, 0.46], [w * 0.55, 0.5, 2.6 - (i % 2) * 1.2, 0.3, 0.3, 0.7]], white, b); b.position.set(-8 + i * w, 3, 0); roof.push(b); scene.add(b);
  }

  /* machines: an invented line of seven, evenly spaced */
  const MC = 7, mx = (i: number) => -6.9 + i * 2, frames: THREE.Group[] = [], hoods: THREE.MeshPhysicalMaterial[] = [];
  const parts: Row[] = [[0, 0, -1.7, 1.16, 0.3, 2.9], [0, 0.3, -2.75, 0.8, 0.75, 0.7], [-0.36, 0.3, -1.25, 0.2, 1.15, 1.05], [0.36, 0.3, -1.25, 0.2, 1.15, 1.05], [0, 1.45, -1.25, 1.02, 0.16, 1.15], [0, 1.3, -2.05, 0.34, 0.34, 1.3], [0.62, 0, -0.35, 0.22, 1.0, 0.34], [-0.5, 0.3, -0.45, 0.05, 1.1, 0.05], [0.42, 0.3, -0.45, 0.05, 1.1, 0.05], [0, 1.36, -0.45, 0.97, 0.05, 0.05]];
  for (let i = 0; i < MC; i++) {
    const f = new THREE.Group(); f.position.x = mx(i); frames.push(f); scene.add(f);
    const m = white.clone(); hoods.push(m); many(unit, parts, m, f); many(cone, [[0, 1.64, -2.45, 0.62, 0.62, 0.62]], m, f); many(tube, [[0, 1.6, -1.25, 0.26, 0.42, 0.26], [0, 2.26, -2.45, 0.66, 0.06, 0.66]], m, f); const s = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.02).translate(0.62, 0.78, -0.17), new THREE.MeshBasicMaterial({ color: 0x4f74ff })); f.add(s);
  }
  /* belts, packing, pallets */
  const kit: Row[] = [[-0.6, 0.42, 1.05, 14.2, 0.08, 0.5, 0, 0.72]]; for (let i = 0; i < MC; i++) kit.push([mx(i), 0.42, 0.18, 0.36, 0.08, 1.3, 0, 0.72], [mx(i), 0, 0.55, 0.3, 0.42, 0.08]); for (let i = 0; i < 15; i++) kit.push([-7.4 + i * 0.96, 0, 1.05, 0.08, 0.42, 0.42]);
  kit.push([6.9, 0, 1.05, 1.1, 1.15, 1.1], [6.9, 1.15, 1.05, 0.6, 0.25, 0.6]); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { const h = 1 + Math.floor(r() * 3); kit.push([-6.9 + i * 1.18, 0, 2.35 + j * 0.92, 0.86, 0.1, 0.72, 0, 0.8]); for (let k = 0; k < h; k++) kit.push([-6.9 + i * 1.18, 0.1 + k * 0.42, 2.35 + j * 0.92, 0.8, 0.39, 0.66, (r() - 0.5) * 0.04]); }
  many(unit, kit, white);

  /* around the hall: silos, chillers, offices, trucks, trees */
  const yard: Row[] = [], round: Row[] = [], tips: Row[] = []; for (let i = 0; i < 4; i++) { const x = -10.6 - (i % 2) * 1.75, z = -2.7 + Math.floor(i / 2) * 1.85; round.push([x, 0.7, z, 1.45, 3.5, 1.45], [x, 4.2, z, 1.1, 0.12, 1.1]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) yard.push([x + a * 0.48, 0, z + b * 0.48, 0.09, 0.8, 0.09]); tips.push([x, 0.25, z, 1.45, 0.5, 1.45]); yard.push([x, 4.05, z + 0.0, 0.1, 0.5, 0.1]); }
  yard.push([-9.6, 4.35, -1.75, 3.4, 0.1, 0.12], [-8.8, 3.0, -1.75, 0.1, 1.4, 0.1]); for (let i = 0; i < 5; i++) { yard.push([-6 + i * 2, 0, -5.5, 1.6, 0.85, 1]); round.push([-6.36 + i * 2, 0.85, -5.5, 0.56, 0.08, 0.56], [-5.64 + i * 2, 0.85, -5.5, 0.56, 0.08, 0.56]); } yard.push([-2, 0.5, -4.6, 9, 0.09, 0.09], [-2, 0.68, -4.6, 9, 0.09, 0.09]);
  for (let f = 0; f < 3; f++) { yard.push([-12.4, f * 0.95, 2.3, 3.2, 0.12, 3], [-12.4, f * 0.95 + 0.12, 2.3, 2.95, 0.83, 2.75, 0, 0.62]); for (let i = 0; i < 9; i++) yard.push([-13.9 + i * 0.375, f * 0.95 + 0.12, 3.76, 0.06, 0.83, 0.06], [-10.84, f * 0.95 + 0.12, 0.9 + i * 0.35, 0.06, 0.83, 0.06]); } yard.push([-12.4, 2.85, 2.3, 3.3, 0.16, 3.1], [-12.9, 3, 1.9, 0.9, 0.3, 0.8]);
  const truck = (x: number, z: number, a: number): Row[] => { const t = (u: number, y: number, v: number, w: number, h: number, d: number, s = 1): Row => [x + Math.cos(a) * u + Math.sin(a) * v, y, z - Math.sin(a) * u + Math.cos(a) * v, w, h, d, a, s]; return [t(0, 0.28, 0, 2.7, 1.05, 0.95), t(1.75, 0.2, 0, 0.62, 0.86, 0.88), t(1.95, 0.62, 0, 0.26, 0.32, 0.78, 0.45), ...[-0.95, -0.55, 0.9, 1.72].map((u) => t(u, 0, 0, 0.28, 0.28, 0.98, 0.4))]; };
  yard.push(...truck(10.6, -2, 0), ...truck(10.6, 0.2, 0)); const van = many(unit, truck(0, 0, 0), white);
  for (const [x, z, s] of [[-15.6, 4.1, 1], [-15.4, 0.2, 1.2], [-15.8, -3.6, 0.9], [15.4, -5.6, 1.1], [15.5, -2.2, 0.9], [15.3, 1.6, 1.15], [15.8, 3.9, 0.85], [6.6, -6.9, 1], [9.4, -8.1, 0.9], [-9.4, -7.2, 1.1]]) { yard.push([x, 0, z, 0.07, 1.25 * s, 0.07]); for (let k = 0; k < 5; k++) yard.push([x, 1.18 * s, z, 1.35 * s, 0.05, 0.16, (k * Math.PI) / 5 + x, 0.96]); }
  many(unit, yard, white); many(tube, round, white); many(cone, tips, white);

  /* things that move */
  const NB = 150, bottles = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.066, 0.02], [0.066, 0.15], [0.026, 0.2], [0.026, 0.235], [0, 0.235]].map(([x, y]) => new THREE.Vector2(x, y)), 12), blue, NB); bottles.castShadow = true; bottles.frustumCulled = false; scene.add(bottles);
  const lifts = [0, 1, 2].map(() => { const k = new THREE.Group(); many(unit, [[0, 0.08, 0, 0.62, 0.3, 0.4], [-0.2, 0.38, 0, 0.2, 0.14, 0.36], [0.33, 0.05, 0.12, 0.04, 0.95, 0.04], [0.33, 0.05, -0.12, 0.04, 0.95, 0.04], [-0.12, 0.38, 0.17, 0.03, 0.5, 0.03], [-0.12, 0.38, -0.17, 0.03, 0.5, 0.03], [0, 0.86, 0, 0.42, 0.03, 0.4]], blue, k); many(unit, [[0.66, 0.14, 0, 0.56, 0.36, 0.5]], white, k); scene.add(k); return k; });
  const loopAt = (u: number, v: THREE.Vector3) => { u = ((u % 1) + 1) % 1; const pts: [number, number][] = [[-7.4, 1.68], [7.3, 1.68], [7.3, 0.3], [9, -0.1], [9, 0.5], [7.4, 1.9], [-7.4, 1.86]], n = pts.length, f = u * n, i = Math.floor(f), a = pts[i], b = pts[(i + 1) % n], k = f - i; return v.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k); };

  /* one card per machine */
  const cc = document.createElement("canvas"); cc.width = 1536; cc.height = 1152; const q2 = cc.getContext("2d")!, cards = new THREE.CanvasTexture(cc); cards.colorSpace = THREE.SRGBColorSpace; cards.anisotropy = 8; const speed = Array.from({ length: MC }, () => 0.86 + r() * 0.11);
  const write = (t: number) => { q2.clearRect(0, 0, 1536, 1152); for (let i = 0; i < MC; i++) { const x = (i % 3) * 512 + 14, y = Math.floor(i / 3) * 384 + 14; q2.fillStyle = "#fff"; q2.beginPath(); q2.roundRect(x, y, 484, 356, 34); q2.fill(); q2.fillStyle = "#1238e0";
      q2.font = "600 62px 'Mona Sans Variable'"; q2.fillText(`Machine ${i + 1}`, x + 36, y + 86); q2.fillStyle = "#15191e"; q2.font = "700 118px 'Mona Sans Variable'"; q2.fillText(`${Math.round((speed[i] + Math.sin(t * 0.7 + i * 2) * 0.02) * 100)}%`, x + 32, y + 206); for (let b = 0; b < 14; b++) { const h = 22 + 74 * Math.abs(Math.sin(b * 1.7 + i * 3 + Math.floor(t * 1.5) * 0.35)); q2.fillStyle = b === 13 ? "#1238e0" : "#b9c6f7"; q2.beginPath(); q2.roundRect(x + 36 + b * 30, y + 326 - h, 20, h, 5); q2.fill(); } } cards.needsUpdate = true; };
  write(0); const stands = Array.from({ length: MC }, (_, i) => { const geo = new THREE.PlaneGeometry(1.66, 1.245), uv = geo.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 3) + uv.getX(k)) / 3, (2 - Math.floor(i / 3) + uv.getY(k)) / 3); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: cards, transparent: true, toneMapped: false })), stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: BLUE })); scene.add(m, stem); return { m, stem }; });

  /* what the pointer is on */
  const spots: [string, number, number, number, number][] = [["Resin silos", -11.5, 2.6, -1.8, 0.13], ["Offices", -12.4, 2.2, 2.3, 0.12], ["Chilled water", -2, 0.8, -5.5, 0.1], ["Loading docks", 10.8, 1, -0.9, 0.12]], hall: [string, number, number, number, number][] = [["Production hall", 0, 3.4, 0, 0.42]], inside: typeof spots = [...Array.from({ length: MC }, (_, i) => [`Machine ${i + 1}, running`, mx(i), 1.6, -1.4, 0.09] as [string, number, number, number, number]), ["Storage", -1.6, 1, 2.8, 0.11], ["Packing", 6.9, 1.4, 1.05, 0.08]];
  /* lamps inside the hall, for the night */
  const lamps = [-4.6, 0.4, 5.4].map((x) => { const l = new THREE.PointLight(0xffb56b, 0, 11, 1.6); l.position.set(x, 2.5, 0.6); scene.add(l); return l; });

  let tall = false, clock = 0, turns = 0, dark = false, say: { x: number; y: number; text: string } | null = null, hot = -1, lastWrite = -1, lastS = -1, beat = 0;
  const views: View[] = [], soft = new THREE.Vector2(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), warm = new THREE.Color(0xffb27a), clean = new THREE.Color(0xfff6ea), dim = new THREE.Color(0x9fb4ff), tone = new THREE.Color(), hi = new THREE.Color(0x3d62ff), base = new THREE.Color(0xf2f3f3);
  const view = (s: number) => (s < 5 ? between(views[0], views[1], ease((s - 4) / 0.92)) : between(views[1], views[2], ease((s - 5.08) / 0.6)));
  return {
    scene, cam, tip: () => say, view: ({ s }) => view(Math.max(4, s)), get dark() { return dark; },
    size(w, h) {
      tall = w / h < 0.95; const aspect = (cam.aspect = w / h), v = Math.tan((24 * Math.PI) / 360), fit = (wide: number, high: number, right = 0, lift = 0) => Math.max(wide / 2 / (v * aspect * (1 - right * 2)), high / 2 / (v * (1 - lift * 2)));
      views[0] = tall ? { x: -1.2, y: 1, z: 0.6, up: 36, turn: -28, far: fit(22, 16, 0, 0.17), fov: 24, right: 0, lift: 0.16 } : { x: -1.2, y: 0.9, z: 0.4, up: 27, turn: -27, far: fit(29, 14.5, 0.13), fov: 24, right: 0.13, lift: 0.07 };
      views[1] = tall ? { x: 0, y: 1.7, z: -0.4, up: 40, turn: 24, far: fit(19, 15, 0, 0.18), fov: 24, right: 0, lift: 0.18 } : { x: -0.2, y: 1.7, z: -0.2, up: 38, turn: 25, far: fit(21, 12.4, 0.14), fov: 24, right: 0.14, lift: 0.05 };
      views[2] = { x: 0, y: 1.7, z: -0.2, up: 33, turn: 7, far: tall ? fit(17, 12) : fit(19, 10.4), fov: 24, right: 0, lift: 0 };
    },
    tap() { if (turns - clock < 0.2) turns += 1; },
    frame({ s, t, dt, pointer, live, still, focus }) {
      const lift = ease((s - 4.14) / 0.6), show = ease((s - 4.62) / 0.3), v = view(s), free = 1 - ease((s - 5.1) / 0.4);
      soft.x = damp(soft.x, live ? pointer.x : still ? 0 : Math.sin(t * 0.25) * 0.5, 2.6, dt); soft.y = damp(soft.y, live ? pointer.y : 0, 2.6, dt);

      /* the sun: a click sends it once around, and scrolling on brings the night */
      const left = turns - clock; clock += Math.min(left, dt * 0.42 * Math.min(1, left * 4 + 0.05) * Math.min(1, (1.02 - left) * 5 + 0.15));
      const a = (0.11 + (clock % 1) + 0.5 * ease((s - 5.12) / 0.46)) * Math.PI * 2, high = Math.sin(a), light = Math.min(1, Math.max(0, high * 3 + 0.35)), up = Math.max(0.18, Math.abs(high)); dark = light < 0.55;
      sun.position.set(-Math.cos(a) * 30 * (high < 0 ? -1 : 1), up * 34, 14).normalize().multiplyScalar(42); sun.color.copy(warm).lerp(clean, Math.min(1, Math.max(0, high * 1.8))).lerp(dim, 1 - light); sun.intensity = 0.35 + 3.3 * light;
      scene.environmentIntensity = 0.12 + 0.6 * light; sky.copy(night).lerp(day, light); glass.emissiveIntensity = (1 - light) * 2.6; glass.opacity = 0.32 + (1 - light) * 0.5; for (const l of lamps) l.intensity = (1 - light) * 26;
      roof.forEach((b, i) => { const u = ease((lift * 1.6 - i * 0.075) / 0.95); b.position.y = 3 + u * 17; b.rotation.z = Math.sin(u * Math.PI) * 0.1; b.visible = u < 0.995; });
      v.up += soft.y * 4 * free * ease((s - 3.9) / 0.2); v.turn += soft.x * 9 * free * ease((s - 3.9) / 0.2); v.far *= 1 - focus * 0.1; stand(cam, v);

      // the bottles alone don't need new shadows on every frame
      sun.shadow.needsUpdate = ((Math.abs(s - lastS) > 1e-4 || left > 0) && !studio.lite) || beat++ % 3 === 0; lastS = s;

      /* what runs */
      for (let i = 0; i < NB; i++) { const m = i % MC, u = (i / NB + t * 0.028) % 1, go = u * (7.2 - mx(m) + 1.6), on = go < 1.35, x = on ? mx(m) : mx(m) + go - 1.35, z = on ? -0.38 + go : 1.05 + ((i % 3) - 1) * 0.13; bottles.setMatrixAt(i, x > 6.4 ? M.makeScale(0, 0, 0) : M.makeTranslation(x, 0.5, z)); } bottles.instanceMatrix.needsUpdate = true;
      lifts.forEach((k, i) => { const u = t * 0.018 + i * 0.36; loopAt(u, v3); loopAt(u + 0.004, v4); k.position.copy(v3); const turn = Math.atan2(-(v4.z - v3.z), v4.x - v3.x); k.rotation.y += Math.atan2(Math.sin(turn - k.rotation.y), Math.cos(turn - k.rotation.y)) * Math.min(1, dt * 6); });
      van.position.set(((t * 1.5) % 44) - 22, 0.02, 5.45); van.visible = Math.abs(van.position.x) < 15.2;

      /* pointing */
      say = null; hot = -1;
      if (live && !focus && (Math.abs(s - 4) < 0.12 || Math.abs(s - 5) < 0.12)) { let best = 9; for (const [text, x, y, z, reach] of [...spots, ...(lift < 0.3 ? hall : inside)]) { v3.set(x, y, z).project(cam); const e = Math.hypot((v3.x - pointer.x) * Math.min(1, cam.aspect), v3.y - pointer.y) / reach; if (e < 1 && e < best) { best = e; say = { x: v3.x, y: v3.y, text }; hot = lift >= 0.3 && text.startsWith("Machine") ? Number(text[8]) - 1 : -1; } } }
      hoods.forEach((m, i) => { m.color.lerp(tone.copy(i === hot ? hi : base), 1 - Math.exp(-dt * 9)); });
      if (t - lastWrite > 0.5 || t < lastWrite) { lastWrite = t; if (show > 0 && !still) write(t); }
      stands.forEach(({ m, stem }, i) => { const u = ease(show * 1.7 - i * 0.08), low = 2.3, y = 3.3 + (i % 2) * 1.15; m.visible = stem.visible = u > 0.01; stem.position.set(mx(i), low, -2.2); stem.scale.y = Math.max(0.001, (y - low) * u); m.position.set(mx(i), low + stem.scale.y + 0.6 * u, -2.2); m.scale.setScalar(Math.max(0.001, u * (i === hot ? 1.14 : 1))); m.quaternion.copy(cam.quaternion); });
      const L = studio.look; L.exposure = 1.02; L.bloom = 0.06 + (1 - light) * 0.12; L.ao = 0.95; L.aoSize = 1.15; L.aoTint.setRGB(0.12, 0.15, 0.24); L.focus = v.far; L.blur = still ? 0 : 1.5; L.vignette = 0.2; L.grain = 0.01;
    },
  };
}
