import * as THREE from "three";
import { Batch, RD, RH, RW, canvasTex, clamp, glow, lerp, mesh, paint, rng, smooth } from "./kit";

export interface Room {
  group: THREE.Group;
  /** t = seconds, f = how open and in view the room is (0 to 1), k = local scroll through the room (-1 to 1). */
  tick?: (t: number, f: number, k: number) => void;
  light: { color: string; at: [number, number, number]; power: number };
  nook: [number, number, number, number]; // where the little turtle hides: x, y, z, facing
}
type Maker = () => Room;

const F = Math.PI / 2;

function shell(b: Batch, wall: string, floor: string, side = wall) {
  b.plane(RW, RH, wall, [0, RH / 2, -RD / 2 + 0.01]);
  b.plane(RD, RH, side, [-RW / 2 + 0.01, RH / 2, 0], [0, F, 0]);
  b.plane(RD, RH, side, [RW / 2 - 0.01, RH / 2, 0], [0, -F, 0]);
  b.plane(RW, RD, floor, [0, 0.006, 0], [-F, 0, 0]);
  b.plane(RW, RD, "#f6e6d3", [0, RH - 0.006, 0], [F, 0, 0]);
  // skirting
  b.box(RW, 0.12, 0.05, floor, 0, 0, -RD / 2 + 0.03);
}
function rug(b: Batch, w: number, d: number, c1: string, c2: string, x: number, z: number) {
  b.box(w, 0.025, d, c1, x, 0, z);
  b.box(w - 0.24, 0.03, d - 0.24, c2, x, 0, z);
  b.box(w - 0.4, 0.034, d - 0.4, c1, x, 0, z);
  for (let i = -2; i <= 2; i++) b.box(0.22, 0.038, 0.22, c2, x + (i * (w - 0.9)) / 4, 0, z, [0, Math.PI / 4, 0]);
}
function plant(b: Batch, x: number, z: number, s = 1, pot = "#d8663a") {
  const r = rng(Math.round(x * 97 + z * 31 + 500));
  b.cyl(0.2 * s, 0.14 * s, 0.34 * s, pot, x, 0, z).blob(0.8 * s, 0.8 * s, x, z);
  for (let i = 0; i < 11; i++) {
    const a = r() * 6.28, h = (0.6 + r() * 0.7) * s, out = (0.16 + r() * 0.34) * s;
    b.tube([[x, 0.3 * s, z], [x + Math.cos(a) * out * 0.4, 0.3 * s + h * 0.7, z + Math.sin(a) * out * 0.4], [x + Math.cos(a) * out, 0.3 * s + h, z + Math.sin(a) * out]], 0.018 * s, "#2f7a4a", 6);
    const leaf = new THREE.SphereGeometry(0.13 * s, 8, 6);
    leaf.scale(0.5, 1.25, 0.2);
    b.geo(leaf, r() > 0.5 ? "#3f9a5c" : "#2b7f55", [x + Math.cos(a) * out, 0.3 * s + h, z + Math.sin(a) * out], [r() - 0.5, -a, 0.5 - r()]);
  }
}
function table(b: Batch, w: number, d: number, h: number, c: string, x: number, z: number, leg = c) {
  b.soft(w, 0.08, d, c, x, h - 0.08, z, 0.03);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.07, h - 0.08, 0.07, leg, x + sx * (w / 2 - 0.1), 0, z + sz * (d / 2 - 0.1));
  b.blob(w * 1.25, d * 1.5, x, z);
}
function stool(b: Batch, c: string, x: number, z: number) {
  b.cyl(0.2, 0.2, 0.07, c, x, 0.55, z);
  for (let i = 0; i < 3; i++) b.cyl(0.02, 0.02, 0.56, "#3a2a24", x + Math.cos(i * 2.1) * 0.13, 0, z + Math.sin(i * 2.1) * 0.13);
  b.blob(0.6, 0.6, x, z);
}
function lampHang(b: Batch, g: THREE.Group, x: number, z: number, drop: number, shade: string, bulb = "#ffe2a0") {
  b.cyl(0.012, 0.012, drop, "#2a2030", x, RH - drop, z, undefined, 6);
  b.geo(new THREE.CylinderGeometry(0.08, 0.3, 0.24, 24, 1, true).scale(1, 1, 1), shade, [x, RH - drop, z]);
  b.geo(new THREE.CylinderGeometry(0.075, 0.29, 0.235, 24, 1, true).scale(-1, 1, 1), "#fff0cf", [x, RH - drop, z]);
  g.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), glow(bulb, 1.4), x, RH - drop - 0.06, z, false));
}

/* ------------------------------------------------ 1. film studio */
const film: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#1a5a7a", "#c9703a", "#17506e");
  rug(b, 3.2, 1.9, "#a3283c", "#f3b04b", 0.3, 0.5);
  // the big upright screen
  const v = document.createElement("video");
  Object.assign(v, { src: "/media/marwi.mp4", muted: true, loop: true, playsInline: true, preload: "auto" });
  v.setAttribute("playsinline", "");
  const tex = new THREE.VideoTexture(v);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const poster = new THREE.TextureLoader().load("/media/marwi-poster.webp");
  poster.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.MeshBasicMaterial({ map: poster, toneMapped: false });
  v.addEventListener("playing", () => { scr.map = tex; scr.needsUpdate = true; }, { once: true });
  b.soft(1.78, 3.0, 0.14, "#241a2e", 0.1, 0.16, -2.05, 0.06);
  g.add(mesh(new THREE.PlaneGeometry(1.6, 2.84), scr, 0.1, 1.66, -1.97, false));
  // film frames drying on a line
  const loader = new THREE.TextureLoader();
  b.tube([[-2.95, 2.95, -1.5], [-1.9, 2.72, -1.55], [-0.95, 2.92, -1.6]], 0.012, "#f7e3c0");
  ["dusk", "camp", "house"].forEach((n, i) => {
    const m = loader.load(`/media/marwi-${n}.webp`);
    m.colorSpace = THREE.SRGBColorSpace;
    const p = mesh(new THREE.PlaneGeometry(0.44, 0.78), new THREE.MeshStandardMaterial({ map: m, side: 2, roughness: 0.7, emissive: "#fff", emissiveMap: m, emissiveIntensity: 0.25 }), -2.5 + i * 0.6, 2.36 - (i === 1 ? 0.05 : 0), -1.52);
    p.rotation.z = (i - 1) * 0.05;
    g.add(p);
    b.box(0.05, 0.1, 0.04, "#f3b04b", -2.5 + i * 0.6, 2.7 - (i === 1 ? 0.05 : 0), -1.5);
  });
  // camera on tripod
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09 + 0.5;
    b.tube([[1.35, 1.25, 0.7], [1.35 + Math.cos(a) * 0.42, 0, 0.7 + Math.sin(a) * 0.42]], 0.025, "#2b2330", 2);
  }
  b.blob(1.2, 1.2, 1.35, 0.7);
  const cam = new THREE.Group(), cb = new Batch();
  cb.soft(0.34, 0.36, 0.6, "#2b2330", 0, 0, 0, 0.04).cyl(0.13, 0.15, 0.32, "#17121d", 0, 0.02, -0.45, [F, 0, 0]).cyl(0.17, 0.17, 0.09, "#e2543a", 0.0, 0.36, 0.12, [0, 0, F]).cyl(0.17, 0.17, 0.09, "#e2543a", 0.0, 0.36, -0.2, [0, 0, F]);
  cb.build(cam);
  cam.position.set(1.35, 1.25, 0.7);
  g.add(cam);
  // desk with monitor and tablet
  table(b, 1.7, 0.75, 0.86, "#f0c98f", 2.0, -1.55, "#8a4a2c");
  b.soft(1.0, 0.62, 0.05, "#241a2e", 2.05, 1.0, -1.75, 0.03).box(0.08, 0.2, 0.08, "#241a2e", 2.05, 0.84, -1.75);
  const edit = canvasTex(256, 160, (c) => {
    c.fillStyle = "#1c1430"; c.fillRect(0, 0, 256, 160);
    const cols = ["#ff8a4a", "#ffd34e", "#4fc3c9", "#e2543a", "#8f7cf0"], r = rng(4);
    for (let y = 0; y < 5; y++) { let x = 8; while (x < 240) { const w = 14 + r() * 50; c.fillStyle = cols[(r() * 5) | 0]; c.fillRect(x, 78 + y * 15, Math.min(w, 246 - x), 11); x += w + 3; } }
    c.fillStyle = "#e8683a"; c.fillRect(8, 8, 104, 62); c.fillStyle = "#ffd98a"; c.beginPath(); c.arc(70, 40, 12, 0, 7); c.fill();
    c.fillStyle = "#6fd0d8"; for (let i = 0; i < 60; i++) { const h = 4 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 48; c.fillRect(122 + i * 2.1, 40 - h / 2, 1.4, h); }
  });
  g.add(mesh(new THREE.PlaneGeometry(0.92, 0.55), new THREE.MeshBasicMaterial({ map: edit, toneMapped: false }), 2.05, 1.31, -1.72, false));
  b.soft(0.5, 0.03, 0.3, "#efe6da", 1.8, 0.86, -1.42, 0.01).cyl(0.06, 0.05, 0.13, "#e2543a", 2.65, 0.86, -1.4);
  stool(b, "#e2543a", 2.0, -0.8);
  // studio lights
  const heads: THREE.Object3D[] = [];
  for (const [x, z, c] of [[-2.3, -0.4, "#ffd28a"], [2.5, 0.9, "#8fe0f0"]] as const) {
    b.cyl(0.03, 0.03, 2.1, "#2b2330", x, 0, z).cyl(0.26, 0.3, 0.05, "#2b2330", x, 0, z).blob(0.9, 0.9, x, z);
    const h = new THREE.Group(), hb = new Batch();
    hb.soft(0.6, 0.46, 0.22, "#2b2330", 0, -0.23, 0, 0.04);
    hb.build(h);
    h.add(mesh(new THREE.PlaneGeometry(0.52, 0.38), glow(c, 1.5), 0, 0, 0.115, false));
    h.position.set(x, 2.2, z);
    h.lookAt(0, 1.0, 1.4);
    heads.push(h);
    g.add(h);
  }
  // reels on the wall and paint pots
  for (let i = 0; i < 3; i++) b.torus(0.27, 0.05, ["#f3b04b", "#e2543a", "#f6e6d3"][i], 1.5 + i * 0.62, 2.85 - (i % 2) * 0.12, -2.24).cyl(0.07, 0.07, 0.05, "#f6e6d3", 1.5 + i * 0.62, 2.83 - (i % 2) * 0.12, -2.24, [F, 0, 0]);
  b.soft(0.7, 0.75, 0.6, "#f3b04b", -2.45, 0, -1.7, 0.04).soft(0.55, 0.5, 0.5, "#e2543a", -2.5, 0.75, -1.72, 0.04).blob(1.1, 1, -2.45, -1.7);
  b.build(g);
  return {
    group: g,
    light: { color: "#ffb56b", at: [0.2, 2.6, 0.3], power: 26 },
    nook: [-0.9, 0.04, 1.35, 0.4],
    tick(t, f) {
      cam.rotation.y = Math.sin(t * 0.5) * 0.25 + 0.3;
      heads.forEach((h, i) => (h.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.03));
      if (f > 0.05 && v.paused) v.play().catch(() => {});
      if (f <= 0.05 && !v.paused) v.pause();
    },
  };
};

/* ------------------------------------------------ 2. records room: 122 drawers */
const records: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#f2b631", "#7a3b2a", "#e6a526");
  const COLS = 14, ROWS = 9, W = 0.34, H = 0.285;
  b.soft(COLS * W + 0.22, ROWS * H + 0.28, 0.5, "#0b4a3f", 0, 0.16, -2.0, 0.04).box(COLS * W + 0.4, 0.16, 0.6, "#083a32", 0, 0, -2.0).box(COLS * W + 0.4, 0.09, 0.62, "#0f6152", 0, ROWS * H + 0.42, -2.0);
  const drawer = new THREE.BoxGeometry(W - 0.035, H - 0.035, 0.44);
  const n = 122;
  const inst = new THREE.InstancedMesh(drawer, new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
  const knobs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.03, 0.04), new THREE.MeshStandardMaterial({ color: "#ffe3a1", roughness: 0.35, metalness: 0.3 }), n);
  const tags = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshBasicMaterial({ color: "#fff6e2" }), n);
  const spots: [number, number][] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (r === ROWS - 1 && c >= COLS - 4) continue;
    spots.push([(c - (COLS - 1) / 2) * W, 0.3 + (ROWS - 1 - r) * H + H / 2]);
  }
  const old = new THREE.Color("#b86a3a"), done = new THREE.Color("#19a583"), hot = new THREE.Color("#ffd977"), col = new THREE.Color();
  const m4 = new THREE.Matrix4();
  inst.castShadow = inst.receiveShadow = true;
  g.add(inst, knobs, tags);
  // the paper chute: sheets fly from the pile into drawers
  const sheets = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.36), new THREE.MeshStandardMaterial({ color: "#fffaf0", side: 2, roughness: 0.9, emissive: "#fff3dd", emissiveIntensity: 0.25 }), 16);
  g.add(sheets);
  const rs = rng(11);
  const targets = Array.from({ length: 16 }, () => (rs() * n) | 0);
  table(b, 1.8, 0.85, 0.85, "#c9703a", -1.55, 0.5, "#5b2a1f");
  const r2 = rng(8);
  for (let s = 0; s < 3; s++) for (let i = 0; i < 9 - s * 2; i++) b.box(0.34, 0.035, 0.44, i % 3 ? "#fff4dd" : "#f0dcb8", -2.1 + s * 0.45, 0.85 + i * 0.036, 0.5, [0, (r2() - 0.5) * 0.4, 0]);
  // laptop with a live chart
  b.soft(0.6, 0.03, 0.4, "#2b2330", -0.95, 0.85, 0.55, 0.01).box(0.6, 0.4, 0.025, "#2b2330", -0.95, 0.87, 0.34, [-0.2, 0, 0]);
  const chart = canvasTex(192, 128, (c) => {
    c.fillStyle = "#fff8ea"; c.fillRect(0, 0, 192, 128);
    [40, 58, 50, 72, 66, 90, 98].forEach((h, i) => { c.fillStyle = i > 4 ? "#19a583" : "#f2b631"; c.fillRect(16 + i * 23, 112 - h, 16, h); });
  });
  const lap = mesh(new THREE.PlaneGeometry(0.54, 0.34), new THREE.MeshBasicMaterial({ map: chart, toneMapped: false }), -0.95, 1.075, 0.372, false);
  lap.rotation.x = -0.2;
  g.add(lap);
  stool(b, "#19a583", -1.2, 1.25);
  // library ladder
  for (const x of [1.75, 2.2]) b.tube([[x, 0, -0.75], [x, 2.75, -1.6]], 0.03, "#ffd977", 2);
  for (let i = 1; i < 9; i++) b.tube([[1.75, i * 0.31, -0.75 - i * 0.095], [2.2, i * 0.31, -0.75 - i * 0.095]], 0.022, "#ffd977", 1);
  b.soft(0.7, 0.42, 0.5, "#b86a3a", 2.3, 0, 0.7, 0.03).soft(0.6, 0.38, 0.46, "#d8844a", 2.32, 0.42, 0.68, 0.03, [0, 0.2, 0]).blob(1.1, 0.9, 2.3, 0.7);
  lampHang(b, g, -1.3, 0.4, 0.95, "#0b4a3f");
  lampHang(b, g, 1.2, 0.4, 0.95, "#0b4a3f");
  b.build(g);
  const e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    group: g,
    light: { color: "#ffdf9a", at: [0, 2.7, 0.6], power: 24 },
    nook: [2.32, 0.82, 0.68, -0.5],
    tick(t, f, k) {
      const wave = lerp(-1, 15, clamp((k + 0.75) / 1.1)); // sweeps across as you scroll
      for (let i = 0; i < n; i++) {
        const [x, y] = spots[i], cN = x / W + 6.5, ph = Math.sin(t * 0.9 + i * 2.399);
        const on = cN + Math.sin(i * 7.1) * 1.6 < wave;
        const edge = Math.exp(-((cN - wave) ** 2) * 0.5);
        const out = f * (0.26 * edge + (ph > 0.93 ? (ph - 0.93) * 3 : 0));
        m4.makeTranslation(x, y, -1.95 + out); inst.setMatrixAt(i, m4);
        m4.makeTranslation(x, y - 0.05, -1.71 + out); knobs.setMatrixAt(i, m4);
        m4.makeTranslation(x, y + 0.045, -1.726 + out); tags.setMatrixAt(i, m4);
        inst.setColorAt(i, col.copy(on ? done : old).lerp(hot, edge * 0.7).offsetHSL(0, 0, Math.sin(i * 3.7) * 0.025));
      }
      inst.instanceMatrix.needsUpdate = knobs.instanceMatrix.needsUpdate = tags.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      for (let i = 0; i < 16; i++) {
        const u = (t * 0.16 + i / 16) % 1, [tx, ty] = spots[targets[i]], s = smooth(u);
        p.set(lerp(-1.8, tx, s), lerp(1.2, ty, s) + Math.sin(u * Math.PI) * 0.9, lerp(0.5, -1.55, s) + Math.sin(u * Math.PI) * 0.7);
        q.setFromEuler(e.set(u * 5 + i, Math.sin(u * 6 + i) * 0.7, u * 2.4));
        m4.compose(p, q, one.setScalar(u < 0.06 || u > 0.94 ? 0.001 : 1));
        sheets.setMatrixAt(i, m4);
      }
      one.setScalar(1);
      sheets.instanceMatrix.needsUpdate = true;
    },
  };
};

/* ------------------------------------------------ 3. plant floor */
const plantFloor: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#d9e6e4", "#4b6470", "#c4d6d6");
  b.box(RW, 0.5, 0.04, "#d8492b", 0, 0.7, -RD / 2 + 0.04);
  for (let i = 0; i < 9; i++) b.box(0.34, 0.012, 0.09, i % 2 ? "#ffd34e" : "#2b2330", -2.72 + i * 0.68, 0.01, 2.12);
  const machine = (color: string) => {
    const m = new THREE.Group(), mb = new Batch();
    mb.soft(0.95, 0.62, 0.62, color, 0, 0, 0, 0.05).soft(0.4, 0.55, 0.5, "#f6efe2", -0.2, 0.62, 0, 0.04).cyl(0.24, 0.07, 0.34, "#ffd34e", -0.2, 1.17, 0).box(0.3, 0.2, 0.02, "#17303a", 0.24, 0.32, 0.32).cyl(0.035, 0.035, 0.2, "#2b2330", 0.36, 0.62, 0.18);
    mb.build(m);
    const lampM = mesh(new THREE.SphereGeometry(0.055, 10, 8), glow("#7dff9a", 1.3), 0.36, 0.86, 0.18, false);
    const press = mesh(new THREE.BoxGeometry(0.2, 0.2, 0.4), paint("#8fa8ae", { metalness: 0.4, roughness: 0.35 }), 0.24, 0.72, 0);
    m.add(lampM, press);
    return { m, press };
  };
  const ms: { m: THREE.Group; press: THREE.Mesh; extra: boolean; x: number; z: number }[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const extra = c === 2;
    const x = -1.95 + c * 1.95, z = -1.65 + r * 1.32;
    const k = machine(extra ? "#2f8fa3" : "#d8492b");
    k.m.position.set(x, 0, z);
    g.add(k.m);
    ms.push({ ...k, extra, x, z });
    if (!extra) b.blob(1.5, 1.1, x, z);
    b.box(1.25, 0.012, 0.92, extra ? "#ffd34e" : "#5c7884", x, 0.004, z);
    b.box(1.17, 0.016, 0.84, "#4b6470", x, 0.004, z);
  }
  // conveyors in front of each row
  const belts = [-1.12, 0.2, 1.52];
  belts.forEach((z) => {
    b.box(RW - 0.3, 0.06, 0.26, "#2b2330", 0, 0.3, z);
    b.box(RW - 0.3, 0.05, 0.03, "#ffd34e", 0, 0.33, z + 0.14).box(RW - 0.3, 0.05, 0.03, "#ffd34e", 0, 0.33, z - 0.14);
    for (let i = 0; i < 6; i++) b.box(0.06, 0.3, 0.2, "#8fa8ae", -2.6 + i * 1.04, 0, z);
    b.blob(RW - 0.2, 0.6, 0, z);
  });
  // bottles: lathe profile, instanced
  const prof = [[0, 0], [0.085, 0], [0.095, 0.02], [0.095, 0.2], [0.07, 0.26], [0.035, 0.3], [0.035, 0.34], [0, 0.34]].map((p) => new THREE.Vector2(p[0], p[1]));
  const N = 51;
  const bottles = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 12), new THREE.MeshStandardMaterial({ roughness: 0.25 }), N);
  bottles.castShadow = true;
  const cols = ["#ffffff", "#6fd0e8", "#ffd34e"].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) bottles.setColorAt(i, cols[i % 3]);
  g.add(bottles);
  // overhead pipes and gauges
  b.tube([[-3, 3.05, -2.0], [3, 3.05, -2.0]], 0.07, "#2f8fa3", 2).tube([[-3, 2.82, -2.05], [3, 2.82, -2.05]], 0.05, "#d8492b", 2);
  for (const x of [-1.95, 0, 1.95]) b.tube([[x, 3.05, -2.0], [x - 0.2, 2.4, -1.9], [x - 0.2, 1.5, -1.65]], 0.03, "#2f8fa3", 12);
  // forklift
  const fl = new THREE.Group(), fb = new Batch();
  fb.soft(0.5, 0.24, 0.34, "#ffb52e", 0, 0.1, 0, 0.04).box(0.03, 0.5, 0.03, "#2b2330", -0.14, 0.3, 0.13).box(0.03, 0.5, 0.03, "#2b2330", -0.14, 0.3, -0.13).box(0.36, 0.03, 0.32, "#2b2330", -0.02, 0.78, 0).box(0.04, 0.72, 0.28, "#2b2330", 0.28, 0.06, 0).box(0.28, 0.02, 0.22, "#8fa8ae", 0.42, 0.1, 0).soft(0.26, 0.24, 0.26, "#c98d54", 0.44, 0.12, 0, 0.02);
  for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) fb.cyl(0.085, 0.085, 0.06, "#1b1620", x, 0.055, z, [F, 0, 0]);
  fb.build(fl);
  g.add(fl);
  lampHang(b, g, -1.5, 0.2, 0.55, "#17303a", "#eafcff");
  lampHang(b, g, 1.5, 0.2, 0.55, "#17303a", "#eafcff");
  b.build(g);
  const m4 = new THREE.Matrix4();
  return {
    group: g,
    light: { color: "#e8fbff", at: [0, 2.7, 0.5], power: 24 },
    nook: [-2.45, 0.02, 1.95, 0.8],
    tick(t, _f, k) {
      const grow = smooth((k + 0.25) / 0.5);
      ms.forEach((m, i) => {
        if (m.extra) {
          const s = clamp(grow * 1.6 - (i / 9) * 0.5);
          m.m.scale.setScalar(Math.max(0.001, s));
          m.m.position.y = (1 - s) * 1.4;
          m.m.rotation.y = (1 - s) * 2;
        }
        m.press.position.y = 0.72 + Math.max(0, Math.sin(t * 3 + i * 1.3)) * 0.14;
      });
      for (let i = 0; i < N; i++) {
        const lane = i % 3, u = ((i / N) * 1 + t * 0.035 * (1 + lane * 0.15)) % 1;
        m4.makeTranslation(lerp(-2.75, 2.75, u), 0.36, belts[lane]);
        bottles.setMatrixAt(i, m4);
      }
      bottles.instanceMatrix.needsUpdate = true;
      const u = (t * 0.07) % 2, go = u < 1;
      fl.position.set(lerp(-2.4, 2.4, go ? smooth(u) : smooth(2 - u)), 0, 1.98);
      fl.rotation.y = go ? 0 : Math.PI;
    },
  };
};

/* ------------------------------------------------ 4. model workshop: the house that opens */
const workshop: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#f0a876", "#5d3a2e", "#e39a69");
  // turntable
  b.cyl(1.55, 1.65, 0.5, "#fff1dc", 0, 0, -0.25, undefined, 48).cyl(1.58, 1.58, 0.05, "#c2491d", 0, 0.47, -0.25, undefined, 48).blob(4.2, 3.6, 0, -0.25);
  const model = new THREE.Group();
  model.position.set(0, 0.53, -0.25);
  g.add(model);
  const L: THREE.Group[] = [];
  const layer = (fn: (b: Batch) => void) => { const l = new THREE.Group(), lb = new Batch(); fn(lb); lb.build(l); model.add(l); L.push(l); };
  const W = 2.05, D = 1.3;
  layer((q) => { for (const z of [-D / 2, 0, D / 2]) q.box(W, 0.07, 0.07, "#54707c", 0, 0.12, z); for (let i = 0; i <= 5; i++) q.box(0.05, 0.05, D, "#54707c", -W / 2 + (i * W) / 5, 0.14, 0); for (const x of [-0.95, 0, 0.95]) for (const z of [-0.6, 0.6]) q.box(0.12, 0.13, 0.12, "#3b515c", x, 0, z); });
  layer((q) => { q.box(W, 0.06, D, "#d99a5b", 0, 0.2, 0); for (let i = 0; i < 9; i++) q.box(0.012, 0.064, D, "#b87840", -0.92 + i * 0.23, 0.2, 0); q.soft(0.6, 0.18, 0.32, "#2f8fa3", -0.6, 0.26, -0.35).soft(0.6, 0.2, 0.09, "#267a8c", -0.6, 0.36, -0.52).soft(0.34, 0.12, 0.2, "#fff1dc", -0.6, 0.26, 0.05).soft(0.5, 0.16, 0.7, "#fff6e8", 0.62, 0.26, -0.15).soft(0.44, 0.06, 0.16, "#c2491d", 0.62, 0.4, -0.38); });
  layer((q) => { const c = "#fdf6ea"; q.box(W, 0.8, 0.06, c, 0, 0.26, -D / 2).box(0.06, 0.8, D, c, -W / 2, 0.26, 0).box(0.06, 0.8, D, c, W / 2, 0.26, 0).box(0.05, 0.8, D * 0.62, c, 0.2, 0.26, -0.24).box(0.4, 0.8, 0.06, c, -0.84, 0.26, D / 2).box(0.32, 0.8, 0.06, c, 0.9, 0.26, D / 2); });
  const glass = new THREE.MeshStandardMaterial({ color: "#8fe3ee", transparent: true, opacity: 0.5, roughness: 0.1 });
  layer((q) => { for (const x of [-0.62, -0.06, 0.5, 0.74]) q.box(0.04, 0.72, 0.05, "#2b2330", x, 0.28, D / 2 + 0.01); q.box(1.4, 0.04, 0.05, "#2b2330", 0.05, 0.98, D / 2 + 0.01); });
  L[3].add(mesh(new THREE.BoxGeometry(1.34, 0.7, 0.02), glass, 0.05, 0.62, D / 2 + 0.01, false));
  layer((q) => { q.box(W + 0.28, 0.08, D + 0.36, "#c2491d", 0, 1.06, 0.04).box(W + 0.1, 0.05, D + 0.14, "#fdf6ea", 0, 1.14, 0.02); for (let i = 0; i < 3; i++) q.box(0.44, 0.03, 0.6, "#24435c", -0.6 + i * 0.56, 1.2, 0, [0.12, 0, 0]); });
  const lift = [0, 0.22, 0.52, 0.64, 1.28];
  // drafting table, rolls, tools
  table(b, 1.15, 0.8, 0.95, "#fff1dc", -2.2, -1.5, "#c2491d");
  const plan = canvasTex(256, 180, (c) => {
    c.fillStyle = "#1d5f8a"; c.fillRect(0, 0, 256, 180); c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 1;
    for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(i * 10, 0); c.lineTo(i * 10, 180); c.moveTo(0, i * 10); c.lineTo(256, i * 10); c.stroke(); }
    c.strokeStyle = "#fff"; c.lineWidth = 3; c.strokeRect(40, 40, 176, 100); c.beginPath(); c.moveTo(130, 40); c.lineTo(130, 100); c.moveTo(40, 100); c.lineTo(84, 100); c.stroke(); c.beginPath(); c.arc(84, 100, 24, 0, F); c.stroke();
  });
  const planMat = new THREE.MeshStandardMaterial({ map: plan, roughness: 0.9 });
  const sheet = mesh(new THREE.PlaneGeometry(0.95, 0.66), planMat, -2.2, 0.962, -1.5, false);
  sheet.rotation.x = -F;
  const wallPlan = mesh(new THREE.PlaneGeometry(1.5, 1.05), planMat, 2.0, 2.2, -2.27, false);
  const wp2 = mesh(new THREE.PlaneGeometry(0.9, 0.64), planMat, -2.1, 2.35, -2.27, false);
  g.add(sheet, wallPlan, wp2);
  b.cyl(0.24, 0.2, 0.5, "#2f8fa3", 2.55, 0, -1.8).blob(0.9, 0.9, 2.55, -1.8);
  for (let i = 0; i < 5; i++) b.cyl(0.04, 0.04, 0.95, "#fff6e8", 2.5 + Math.sin(i * 2) * 0.1, 0.1, -1.8 + Math.cos(i * 2) * 0.1, [Math.cos(i) * 0.14, 0, Math.sin(i * 3) * 0.14]);
  plant(b, 2.45, 0.95, 1.1, "#2f8fa3");
  stool(b, "#c2491d", -2.1, -0.65);
  lampHang(b, g, 0, -0.25, 0.42, "#c2491d");
  b.build(g);
  return {
    group: g,
    light: { color: "#ffe0b0", at: [0.4, 2.8, 0.6], power: 24 },
    nook: [-1.95, 0.02, 1.2, 0.7],
    tick(t, f, k) {
      model.rotation.y = -0.5 + Math.sin(t * 0.25) * 0.35 + k * 0.5;
      const o = smooth(1 - Math.abs(k - 0.05) / 0.75) * f;
      L.forEach((l, i) => (l.position.y = lift[i] * o + (o > 0.1 ? Math.sin(t * 1.2 + i) * 0.012 : 0)));
    },
  };
};

/* ------------------------------------------------ 5. wet room: pipes you can see */
const wetRoom: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#a8dcdc", "#e9f3ee", "#96d0d2");
  // tiles
  for (let y = 0; y < 5; y++) for (let x = 0; x < 15; x++) if ((x * 7 + y * 5) % 4) b.box(0.375, 0.375, 0.03, (x + y) % 5 ? "#c9ecec" : "#fff8ec", -2.8 + x * 0.4, 0.1 + y * 0.4, -2.28);
  for (let x = 0; x < 8; x++) for (let z = 0; z < 6; z++) if ((x + z) % 2) b.box(0.72, 0.012, 0.72, "#0f5a6b", -2.63 + x * 0.75, 0.004, -1.92 + z * 0.75);
  // four systems
  type P = [number, number, number][];
  const runs: { pts: P; c: string; r: number }[] = [
    { c: "#12a06a", r: 0.055, pts: [[-1.4, 3.5, -2.05], [-1.4, 2.7, -2.05], [-1.4, 1.9, -2.05], [-0.4, 1.72, -2.05], [0.4, 1.72, -2.05], [0.4, 1.2, -2.05]] },
    { c: "#12a06a", r: 0.055, pts: [[-1.62, 3.5, -2.0], [-1.62, 2.4, -2.0], [-1.62, 1.5, -2.0], [-2.0, 1.15, -1.95], [-2.0, 0.85, -1.85]] },
    { c: "#8b98a5", r: 0.065, pts: [[2.3, 3.5, -1.95], [2.3, 3.2, -1.95], [2.3, 2.95, -1.95]] },
    { c: "#fdfdfb", r: 0.075, pts: [[2.75, 0, -1.95], [2.75, 1.2, -1.95], [2.75, 2.2, -1.95], [2.55, 2.6, -1.95]] },
    { c: "#c56a34", r: 0.1, pts: [[0.4, 0.78, -2.0], [0.4, 0.3, -2.0], [0.9, 0.18, -2.0], [1.8, 0.16, -2.0], [2.95, 0.14, -2.0]] },
    { c: "#c56a34", r: 0.1, pts: [[-2.95, 0.14, -2.1], [-1.4, 0.16, -2.05], [-0.4, 0.17, -2.0], [0.42, 0.24, -2.0]] },
  ];
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false, transparent: true, opacity: 0.92 }), runs.length * 6);
  const curves = runs.map((r) => {
    const c = new THREE.CatmullRomCurve3(r.pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.08);
    b.geo(new THREE.TubeGeometry(c, 60, r.r, 12), r.c);
    r.pts.slice(1, -1).forEach((p, i) => i % 2 === 0 && b.ball(r.r * 1.45, r.c, ...p, 12));
    return c;
  });
  g.add(drops);
  // heater tank
  b.soft(0.72, 1.0, 0.6, "#fff8ec", 2.2, 1.95, -1.95, 0.24).cyl(0.09, 0.09, 0.03, "#e2543a", 2.2, 2.35, -1.64, [F, 0, 0]);
  // tub with water
  b.soft(1.75, 0.62, 0.92, "#ffffff", -1.75, 0.1, -1.2, 0.26);
  for (const x of [-2.4, -1.1]) for (const z of [-1.5, -0.9]) b.ball(0.08, "#ffc05c", x, 0.08, z);
  b.blob(2.4, 1.5, -1.75, -1.2);
  const water = mesh(new THREE.CircleGeometry(0.5, 40).scale(1.5, 0.66, 1), paint("#2bb3c9", { roughness: 0.1 }), -1.75, 0.728, -1.2, false);
  water.rotation.x = -F;
  g.add(water);
  b.tube([[-2.0, 0.95, -1.85], [-2.0, 1.12, -1.75], [-2.0, 1.1, -1.5], [-2.0, 0.98, -1.45]], 0.04, "#ffc05c");
  const bubbles = Array.from({ length: 14 }, (_, i) => {
    const s = mesh(new THREE.SphereGeometry(0.05 + (i % 4) * 0.025, 12, 10), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, roughness: 0.05 }), 0, 0, 0, false);
    g.add(s);
    return s;
  });
  // rubber duck
  const duck = new THREE.Group(), db = new Batch();
  db.ball(0.13, "#ffd034", 0, 0.06, 0).ball(0.085, "#ffd034", 0.09, 0.2, 0).cyl(0.0, 0.035, 0.07, "#f26a1b", 0.19, 0.17, 0, [0, 0, -F]);
  db.build(duck);
  g.add(duck);
  // basin, mirror, towels
  b.soft(1.1, 0.16, 0.62, "#ffffff", 0.45, 0.82, -1.85, 0.07).soft(1.0, 0.8, 0.5, "#0b7d55", 0.45, 0.02, -1.9, 0.04).box(0.02, 0.62, 0.01, "#ffc05c", 0.45, 0.1, -1.64).blob(1.6, 1, 0.45, -1.8);
  b.tube([[0.4, 0.95, -2.05], [0.4, 1.25, -2.0], [0.4, 1.28, -1.8], [0.4, 1.18, -1.74]], 0.035, "#ffc05c");
  b.cyl(0.52, 0.52, 0.05, "#ffc05c", 0.45, 2.3, -2.2, [F, 0, 0], 40);
  g.add(mesh(new THREE.CircleGeometry(0.47, 40), paint("#dff8fa", { roughness: 0.05, metalness: 0.2 }), 0.45, 2.325, -2.165, false));
  b.soft(0.62, 0.5, 0.5, "#f26a55", 1.9, 0, 0.4, 0.05).soft(0.54, 0.12, 0.4, "#fff8ec", 1.9, 0.5, 0.4, 0.05).soft(0.52, 0.12, 0.38, "#ffc05c", 1.9, 0.62, 0.4, 0.05).blob(1.1, 0.9, 1.9, 0.4);
  plant(b, 2.45, -0.8, 0.9, "#f26a55");
  lampHang(b, g, 0.4, 0, 0.6, "#0b7d55");
  b.build(g);
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), q = new THREE.Quaternion();
  return {
    group: g,
    light: { color: "#fff6df", at: [0, 2.7, 0.6], power: 24 },
    nook: [0.6, 0.02, 0.7, -0.4],
    tick(t, f) {
      curves.forEach((c, i) => {
        for (let j = 0; j < 6; j++) {
          const u = (t * 0.14 + j / 6) % 1;
          c.getPoint(u, v);
          v.z += runs[i].r * 0.98;
          m4.compose(v, q, s3.set(runs[i].r * 0.42, runs[i].r * 0.42, 0.012).multiplyScalar(f > 0.1 ? 1 : 0.001));
          drops.setMatrixAt(i * 6 + j, m4);
        }
      });
      drops.instanceMatrix.needsUpdate = true;
      duck.position.set(-1.6 + Math.sin(t * 0.4) * 0.35, 0.72 + Math.sin(t * 1.7) * 0.015, -1.15 + Math.cos(t * 0.5) * 0.12);
      duck.rotation.set(Math.sin(t * 1.3) * 0.08, Math.sin(t * 0.3) * 1.2, 0);
      bubbles.forEach((o, i) => {
        const u = (t * 0.09 + i / 14) % 1;
        o.position.set(-1.75 + Math.sin(i * 2.4) * 0.6 + Math.sin(t + i) * 0.08, 0.78 + u * 1.9, -1.2 + Math.cos(i * 1.7) * 0.25);
        o.scale.setScalar(Math.sin(Math.min(1, u * 1.15) * Math.PI) + 0.001);
      });
    },
  };
};

/* ------------------------------------------------ 6. shop */
const shop: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#7a3f9c", "#f0b6a0", "#6d368e");
  const prof = [[0, 0], [0.13, 0], [0.15, 0.03], [0.15, 0.3], [0.12, 0.42], [0.055, 0.5], [0.05, 0.54], [0, 0.54]].map((p) => new THREE.Vector2(p[0], p[1]));
  const cap = new THREE.CylinderGeometry(0.068, 0.068, 0.1, 16).translate(0, 0.58, 0);
  const label = new THREE.CylinderGeometry(0.153, 0.153, 0.18, 24, 1, true, -0.9, 1.8).translate(0, 0.18, 0);
  const per = 13, rows = 3, n = per * rows;
  const body = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 20), new THREE.MeshStandardMaterial({ roughness: 0.22 }), n);
  const caps = new THREE.InstancedMesh(cap, new THREE.MeshStandardMaterial({ roughness: 0.4 }), n);
  const labels = new THREE.InstancedMesh(label, new THREE.MeshStandardMaterial({ color: "#fff8ee", roughness: 0.8 }), n);
  const pal = ["#ff5d8f", "#26c4b4", "#ffc23c", "#4d7bff", "#ff7a3c", "#8ad64a", "#e23a5e"].map((c) => new THREE.Color(c));
  const capsC = ["#ffffff", "#ffc05c", "#2b2330"].map((c) => new THREE.Color(c));
  const m4 = new THREE.Matrix4();
  for (let r = 0; r < rows; r++) {
    const y = 1.02 + r * 0.8;
    b.soft(5.5, 0.07, 0.46, "#ffc05c", 0, y - 0.07, -2.02, 0.02);
    for (let i = 0; i < per; i++) {
      const k = r * per + i;
      m4.makeTranslation(-2.5 + i * (5 / (per - 1)), y, -2.0);
      body.setMatrixAt(k, m4); caps.setMatrixAt(k, m4); labels.setMatrixAt(k, m4);
      body.setColorAt(k, pal[(i + r * 3) % pal.length]);
      caps.setColorAt(k, capsC[(i + r) % 3]);
    }
  }
  body.castShadow = true;
  g.add(body, caps, labels);
  // hero bottle on a podium
  b.cyl(0.85, 0.95, 0.28, "#ffc05c", 0.1, 0, 0.1, undefined, 48).cyl(0.62, 0.7, 0.24, "#fff0f6", 0.1, 0.28, 0.1, undefined, 48).blob(2.6, 2.4, 0.1, 0.1);
  const hero = new THREE.Group();
  const hm = paint("#241a2e", { roughness: 0.18 });
  const hb = mesh(new THREE.LatheGeometry(prof, 48), hm);
  const hc = mesh(cap, paint("#ffc23c", { roughness: 0.25, metalness: 0.6 }));
  const lab = canvasTex(256, 128, (c) => {
    const gr = c.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, "#ff5d8f"); gr.addColorStop(1, "#ffc23c");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 128); c.fillStyle = "#fff"; c.beginPath(); c.arc(128, 64, 44, 0, 7); c.fill(); c.fillStyle = "#7a3f9c"; c.font = "800 44px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Dr.", 128, 67);
  });
  const hl = mesh(new THREE.CylinderGeometry(0.1535, 0.1535, 0.24, 40, 1, true, -1.1, 2.2).translate(0, 0.17, 0), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.5 }));
  hero.add(hb, hc, hl);
  hero.scale.setScalar(2.6);
  g.add(hero);
  // counter with till
  b.soft(1.5, 0.95, 0.65, "#ff5d8f", 2.15, 0, 0.9, 0.06).soft(1.62, 0.08, 0.76, "#fff0f6", 2.15, 0.95, 0.9, 0.03).soft(0.46, 0.28, 0.36, "#26c4b4", 2.35, 1.03, 0.9, 0.05).box(0.34, 0.2, 0.03, "#fff0f6", 2.35, 1.3, 0.84, [-0.3, 0, 0]).blob(2.1, 1.2, 2.15, 0.9);
  // baskets
  for (let i = 0; i < 3; i++) b.soft(0.72, 0.16, 0.5, ["#26c4b4", "#ffc23c", "#ff7a3c"][i], -2.3, i * 0.17, 0.9, 0.04, [0, i * 0.06, 0]);
  b.blob(1.2, 1, -2.3, 0.9);
  // awning strips
  for (let i = 0; i < 15; i++) b.box(0.4, 0.05, 0.75, i % 2 ? "#fff0f6" : "#ff5d8f", -2.8 + i * 0.4, 3.12, -1.9, [0.42, 0, 0]);
  lampHang(b, g, -1.7, 0.7, 0.7, "#ffc05c");
  lampHang(b, g, 1.9, 0.7, 0.7, "#ffc05c");
  b.build(g);
  return {
    group: g,
    light: { color: "#ffd9c0", at: [0, 2.7, 0.8], power: 26 },
    nook: [-2.3, 0.53, 0.9, 0.6],
    tick(t, _f, k) {
      hero.position.set(0.1, 0.6 + Math.sin(t * 1.1) * 0.05, 0.1);
      hero.rotation.set(0, t * 0.5 + k * 3, Math.sin(t * 0.8) * 0.05);
    },
  };
};

/* ------------------------------------------------ 7. trading desk */
const trading: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#0f5c49", "#b5522f", "#0d5142");
  b.soft(5.5, 2.5, 0.12, "#083429", 0, 0.75, -2.18, 0.05);
  // candles generated from a seeded walk, then scanned for fair value gaps
  const N = 34, r = rng(23);
  type C = { o: number; c: number; h: number; l: number };
  const cs: C[] = [];
  let p = 40;
  for (let i = 0; i < N; i++) {
    const drift = i < 9 ? -0.6 : i < 20 ? 1.25 : i < 25 ? -1.2 : 1.1;
    const o = p, c = o + drift + (r() - 0.5) * 4 + (i === 12 || i === 27 ? 6 : 0);
    cs.push({ o, c, h: Math.max(o, c) + r() * 1.6, l: Math.min(o, c) - r() * 1.6 });
    p = c;
  }
  const lo = Math.min(...cs.map((c) => c.l)), hi = Math.max(...cs.map((c) => c.h));
  const Y = (v: number) => 0.95 + ((v - lo) / (hi - lo)) * 2.1, X = (i: number) => -2.55 + i * (5.1 / (N - 1));
  const up = paint("#7df0b0", { emissive: "#2fd98a", emissiveIntensity: 0.65 }), dn = paint("#ff9a80", { emissive: "#ff5a3a", emissiveIntensity: 0.65 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const bars = cs.map((c, i) => {
    const m = c.c >= c.o ? up : dn, o = new THREE.Group();
    const bd = mesh(box, m, 0, 0, 0, false), wk = mesh(box, m, 0, 0, 0, false);
    const h = Math.max(0.03, Y(Math.max(c.o, c.c)) - Y(Math.min(c.o, c.c)));
    bd.scale.set(0.1, h, 0.1); wk.scale.set(0.018, Y(c.h) - Y(c.l), 0.03);
    bd.position.y = (Y(c.o) + Y(c.c)) / 2; wk.position.y = (Y(c.h) + Y(c.l)) / 2;
    o.add(bd, wk);
    o.position.set(X(i), 0, -2.05);
    g.add(o);
    return o;
  });
  const gaps: { m: THREE.Mesh; i: number }[] = [];
  for (let i = 2; i < N; i++) {
    const a = cs[i - 2], c = cs[i];
    const top = c.l > a.h ? c.l : a.l > c.h ? a.l : 0, bot = c.l > a.h ? a.h : a.l > c.h ? c.h : 0;
    if (!top || Y(top) - Y(bot) < 0.05) continue;
    let end = i + 1;
    while (end < N && !(cs[end].l <= bot + (top - bot) / 2 && cs[end].h >= bot)) end++;
    const w = X(Math.min(end, N - 1)) - X(i - 1);
    const m = mesh(new THREE.PlaneGeometry(1, Y(top) - Y(bot)).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: "#ffd34e", transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }), X(i - 1), (Y(top) + Y(bot)) / 2, -2.1, false);
    m.userData.w = w;
    g.add(m);
    gaps.push({ m, i });
  }
  // desk with three screens
  table(b, 3.0, 0.95, 0.86, "#7a2f1c", 0.2, 0.0, "#45180e");
  const scr = canvasTex(256, 144, (c) => {
    c.fillStyle = "#062a22"; c.fillRect(0, 0, 256, 144);
    c.strokeStyle = "#7df0b0"; c.lineWidth = 4; c.beginPath();
    cs.forEach((k, i) => c.lineTo(8 + i * 7.3, 134 - ((k.c - lo) / (hi - lo)) * 120)); c.stroke();
  });
  const sm = new THREE.MeshBasicMaterial({ map: scr, toneMapped: false });
  [-1, 0, 1].forEach((i) => {
    const mon = new THREE.Group(), mb = new Batch();
    mb.soft(0.92, 0.54, 0.05, "#241a2e", 0, 0, 0, 0.03).box(0.06, 0.16, 0.06, "#241a2e", 0, -0.14, 0).box(0.3, 0.02, 0.2, "#241a2e", 0, -0.15, 0);
    mb.build(mon);
    mon.position.set(0.2 + i * 0.96, 1.02, -0.1 + Math.abs(i) * 0.16);
    mon.rotation.y = -i * 0.3;
    const s = mesh(new THREE.PlaneGeometry(0.85, 0.47), sm, 0, 0.27, 0.03, false);
    mon.add(s);
    g.add(mon);
  });
  // chair, seen from behind the desk
  b.soft(0.62, 0.12, 0.58, "#ff7a59", 0.2, 0.5, -0.95, 0.05).soft(0.6, 0.75, 0.12, "#ff7a59", 0.2, 0.62, -1.25, 0.06).cyl(0.04, 0.04, 0.5, "#241a2e", 0.2, 0, -0.95).cyl(0.3, 0.32, 0.05, "#241a2e", 0.2, 0, -0.95).blob(1, 1, 0.2, -0.95);
  b.cyl(0.07, 0.06, 0.15, "#ffd34e", -1.0, 0.86, 0.2).soft(0.3, 0.05, 0.4, "#ff7a59", 1.4, 0.86, 0.2, 0.01, [0, 0.3, 0]).soft(0.28, 0.05, 0.38, "#f6e6d3", 1.4, 0.91, 0.2, 0.01, [0, 0.1, 0]);
  rug(b, 3.6, 1.3, "#ffd34e", "#d8492b", 0.2, 1.3);
  plant(b, -2.4, 0.7, 1.25, "#ff7a59");
  b.soft(0.6, 1.1, 0.55, "#7a2f1c", 2.55, 0, 0.6, 0.03);
  for (let i = 0; i < 3; i++) b.box(0.5, 0.3, 0.02, "#94402a", 2.55, 0.08 + i * 0.35, 0.88).box(0.14, 0.03, 0.04, "#ffd34e", 2.55, 0.24 + i * 0.35, 0.9);
  b.blob(1, 1, 2.55, 0.6);
  b.build(g);
  return {
    group: g,
    light: { color: "#d8ffd9", at: [0, 2.7, 0.7], power: 20 },
    nook: [2.55, 1.1, 0.6, -0.5],
    tick(t, f, k) {
      const head = clamp((k + 0.7) / 0.95) * (N + 3);
      bars.forEach((o, i) => { const s = clamp(head - i) * f; o.scale.y = Math.max(0.001, s); o.position.y = (1 - s) * 1.8 + (i === N - 1 ? Math.sin(t * 3) * 0.03 : 0); });
      gaps.forEach((q) => (q.m.scale.x = Math.max(0.001, clamp((head - q.i) / 5) * q.m.userData.w)));
    },
  };
};

/* ------------------------------------------------ 8. gym */
const gym: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#f47a2a", "#3a2f3e", "#e66c1e");
  b.box(3.4, 0.05, 1.9, "#5a4a5e", 0, 0, -0.3).box(1.5, 0.06, 1.9, "#d9a066", 0, 0, -0.3);
  // mirror
  b.box(2.6, 2.1, 0.04, "#fff1d0", -1.45, 0.75, -2.27);
  g.add(mesh(new THREE.PlaneGeometry(2.46, 1.96), paint("#ffd3a6", { roughness: 0.08, metalness: 0.25 }), -1.45, 1.8, -2.24, false));
  // rack
  for (const x of [-1.05, 1.05]) for (const z of [-1.0, -0.1]) b.box(0.1, 2.6, 0.1, "#fff1d0", x, 0.05, z);
  b.box(2.2, 0.1, 0.1, "#fff1d0", 0, 2.6, -1.0).box(2.2, 0.1, 0.1, "#fff1d0", 0, 2.6, -0.1).box(0.1, 0.1, 1, "#fff1d0", -1.05, 2.6, -0.55).box(0.1, 0.1, 1, "#fff1d0", 1.05, 2.6, -0.55);
  b.blob(3.4, 2.4, 0, -0.4);
  // barbell
  const bar = new THREE.Group(), q = new Batch();
  q.cyl(0.028, 0.028, 3.1, "#dfe7ea", 0, 0, 0, undefined, 12);
  for (const s of [-1, 1]) q.cyl(0.42, 0.42, 0.1, "#d8223a", 0, 1.5 + s * 1.22, 0, undefined, 36).cyl(0.16, 0.16, 0.11, "#dfe7ea", 0, 1.495 + s * 1.22, 0).cyl(0.36, 0.36, 0.08, "#2a63d8", 0, 1.51 + s * 1.34, 0, undefined, 36).cyl(0.26, 0.26, 0.07, "#ffd034", 0, 1.515 + s * 1.44, 0, undefined, 32);
  const inner = new THREE.Group();
  q.build(inner);
  inner.position.y = -1.55;
  const spin = new THREE.Group();
  spin.add(inner);
  spin.rotation.z = F;
  bar.add(spin);
  g.add(bar);
  // bench
  b.soft(0.5, 0.14, 1.7, "#d8223a", 0, 0.52, 0.35, 0.06).box(0.1, 0.5, 0.1, "#241a2e", 0, 0.03, -0.2).box(0.1, 0.5, 0.1, "#241a2e", 0, 0.03, 0.95).box(0.6, 0.06, 0.1, "#241a2e", 0, 0, 0.95);
  // dumbbell shelf
  b.soft(1.7, 0.08, 0.42, "#241a2e", 2.05, 0.62, -1.95, 0.02).soft(1.7, 0.08, 0.42, "#241a2e", 2.05, 0.16, -1.95, 0.02).box(0.08, 0.9, 0.4, "#241a2e", 1.22, 0, -1.95).box(0.08, 0.9, 0.4, "#241a2e", 2.88, 0, -1.95);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const x = 1.48 + i * 0.38, y = 0.33 + r * 0.46, c = ["#ffd034", "#d8223a", "#2a63d8", "#19a583"][i];
    b.cyl(0.095, 0.095, 0.1, c, x, y - 0.05, -1.82, [F, 0, 0]).cyl(0.095, 0.095, 0.1, c, x, y - 0.05, -2.06, [F, 0, 0]).cyl(0.03, 0.03, 0.2, "#dfe7ea", x, y - 0.1, -1.94, [F, 0, 0]);
  }
  // rest timer on the wall
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const cg = c.getContext("2d")!, tt = new THREE.CanvasTexture(c);
  tt.colorSpace = THREE.SRGBColorSpace;
  b.soft(1.4, 0.76, 0.1, "#241a2e", 1.95, 2.05, -2.2, 0.05);
  g.add(mesh(new THREE.PlaneGeometry(1.26, 0.63), new THREE.MeshBasicMaterial({ map: tt, toneMapped: false }), 1.95, 2.43, -2.14, false));
  let last = -1;
  // kettlebells, ball, bottle
  for (const [x, z, col, s] of [[-2.35, 0.9, "#2a63d8", 1], [-1.9, 1.2, "#ffd034", 0.8]] as const) b.ball(0.2 * s, col, x, 0.2 * s, z).torus(0.12 * s, 0.03 * s, "#241a2e", x, 0.44 * s, z).blob(0.7, 0.7, x, z);
  b.ball(0.42, "#19a583", 2.35, 0.42, 0.7, 28).blob(1.1, 1.1, 2.35, 0.7);
  b.build(g);
  return {
    group: g,
    light: { color: "#ffe6c2", at: [0, 2.8, 0.7], power: 24 },
    nook: [0, 0.67, 0.8, 0.2],
    tick(t) {
      const u = (Math.sin(t * 1.5) + 1) / 2;
      bar.position.set(0, lerp(1.35, 2.05, smooth(u)), -0.05);
      bar.rotation.z = Math.sin(t * 2.7) * 0.012;
      const s = 90 - (Math.floor(t) % 91);
      if (s !== last) {
        last = s;
        cg.fillStyle = "#1a0f16"; cg.fillRect(0, 0, 256, 128);
        cg.fillStyle = "#ffb52e"; cg.font = "800 78px 'Anybody Variable', sans-serif"; cg.textAlign = "center"; cg.textBaseline = "middle";
        cg.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, 128, 58);
        cg.fillStyle = "#5a2f1a"; cg.fillRect(20, 108, 216, 8); cg.fillStyle = "#f26a1b"; cg.fillRect(20, 108, (216 * s) / 90, 8);
        tt.needsUpdate = true;
      }
    },
  };
};

/* ------------------------------------------------ 9. wiring room */
const wiring: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#cfe05a", "#4a3fc0", "#c0d24a");
  for (let y = 0; y < 8; y++) for (let x = 0; x < 15; x++) b.cyl(0.018, 0.018, 0.02, "#9fb03a", -2.8 + x * 0.4, 0.4 + y * 0.4, -2.28, [F, 0, 0], 6);
  const pic = (sky: string[], sun: string, hill: string[], v = false) => canvasTex(256, 176, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 120); sky.forEach((s, i) => gr.addColorStop(i / (sky.length - 1), s));
    c.fillStyle = gr; c.fillRect(0, 0, 256, 176);
    c.fillStyle = sun; c.beginPath(); c.arc(150, 72, 30, 0, 7); c.fill();
    hill.forEach((h, k) => { c.fillStyle = h; c.beginPath(); c.moveTo(0, 176); for (let x = 0; x <= 256; x += 8) c.lineTo(x, 100 + k * 24 - Math.sin(x * 0.022 + k * 2) * 16 - Math.sin(x * 0.07 + k) * 6); c.lineTo(256, 176); c.fill(); });
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(96, 136); c.lineTo(96, 104); c.lineTo(118, 136); c.fill(); c.fillRect(86, 138, 36, 5);
    if (v) { c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.arc(128, 88, 26, 0, 7); c.fill(); c.fillStyle = "#4a3fc0"; c.beginPath(); c.moveTo(120, 74); c.lineTo(142, 88); c.lineTo(120, 102); c.fill(); }
  });
  const pics = [
    pic(["#c2417c", "#ff8a4a", "#ffc65c"], "#fff0b0", ["#a8325a", "#5c1f52"]),
    pic(["#1a1650", "#4a3aa8", "#a070d8"], "#fdf6e0", ["#2a2070", "#120e3c"]),
    pic(["#5cc8d8", "#c8f0e0"], "#fff6c0", ["#3fa07a", "#1f6a5a"]),
    pic(["#e04a3a", "#ffa06a"], "#ffe6a0", ["#7a2030", "#3a1028"], true),
    pic(["#ffc65c", "#ffe9b0"], "#ff7a3c", ["#d88a4a", "#8a4a2c"], true),
  ];
  const at: [number, number, number, number][] = [[-2.05, 1.85, -1.85, 1.15], [-0.25, 2.62, -1.6, 0.95], [-0.2, 1.12, -1.6, 0.95], [1.75, 2.5, -1.75, 1.15], [1.8, 1.1, -1.75, 1.15]];
  const cards = at.map(([x, y, z, w], i) => {
    const o = new THREE.Group(), h = w * 0.69;
    const cb = new Batch();
    cb.soft(w + 0.12, h + 0.24, 0.07, "#fffdf4", 0, -(h + 0.24) / 2 - 0.05, 0, 0.05).ball(0.055, i % 2 ? "#4a3fc0" : "#241a2e", -(w + 0.12) / 2, 0, 0.02).ball(0.055, "#241a2e", (w + 0.12) / 2, 0, 0.02).box(w * 0.4, 0.045, 0.01, "#4a3fc0", -w * 0.28, -(h / 2) - 0.13, 0.04).box(w * 0.2, 0.045, 0.01, "#cfc9e8", w * 0.36, -(h / 2) - 0.13, 0.04);
    cb.build(o);
    o.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: pics[i], emissive: "#fff", emissiveMap: pics[i], emissiveIntensity: 0.3, roughness: 0.6 }), 0, 0.02, 0.04, false));
    o.position.set(x, y, z);
    g.add(o);
    return o;
  });
  const wires: [number, number, string][] = [[0, 1, "#241a2e"], [0, 2, "#4a3fc0"], [1, 3, "#f0476a"], [2, 4, "#241a2e"], [1, 4, "#4a3fc0"]];
  const pulses: { c: THREE.CatmullRomCurve3; m: THREE.Mesh; o: number }[] = [];
  wires.forEach(([a, z, col], i) => {
    const A = at[a], Z = at[z];
    const s = new THREE.Vector3(A[0] + (A[3] + 0.12) / 2, A[1], A[2] + 0.02), e = new THREE.Vector3(Z[0] - (Z[3] + 0.12) / 2, Z[1], Z[2] + 0.02);
    const mid = Math.max(0.25, (e.x - s.x) / 2);
    const c = new THREE.CatmullRomCurve3([s, new THREE.Vector3(s.x + mid * 0.5, s.y - 0.06, s.z + 0.12), new THREE.Vector3((s.x + e.x) / 2, (s.y + e.y) / 2 - 0.12, s.z + 0.2), new THREE.Vector3(e.x - mid * 0.5, e.y - 0.06, e.z + 0.12), e]);
    b.geo(new THREE.TubeGeometry(c, 40, 0.026, 8), col);
    const m = mesh(new THREE.SphereGeometry(0.058, 12, 10), glow("#ffffff", 1.2), 0, 0, 0, false);
    g.add(m);
    pulses.push({ c, m, o: i * 0.23 });
  });
  // workbench with cable reels
  table(b, 2.6, 0.8, 0.8, "#fffdf4", 0.2, 0.35, "#f0476a");
  for (let i = 0; i < 4; i++) { const x = -0.7 + i * 0.5; b.cyl(0.17, 0.17, 0.04, "#241a2e", x, 0.8, 0.35).cyl(0.12, 0.12, 0.16, ["#f0476a", "#4a3fc0", "#ffb52e", "#19a583"][i], x, 0.84, 0.35).cyl(0.17, 0.17, 0.04, "#241a2e", x, 1.0, 0.35); }
  stool(b, "#f0476a", -1.7, 0.7);
  b.soft(0.8, 0.8, 0.6, "#f0476a", 2.4, 0, 0.35, 0.05).box(0.6, 0.03, 0.02, "#ffd9e0", 2.4, 0.55, 0.66).box(0.6, 0.03, 0.02, "#ffd9e0", 2.4, 0.4, 0.66).ball(0.035, "#7dff9a", 2.65, 0.2, 0.66).blob(1.2, 1, 2.4, 0.35);
  b.build(g);
  return {
    group: g,
    light: { color: "#fffbe0", at: [0, 2.7, 0.7], power: 22 },
    nook: [2.4, 0.8, 0.35, -0.4],
    tick(t) {
      cards.forEach((c, i) => (c.rotation.z = Math.sin(t * 0.7 + i * 1.9) * 0.008));
      pulses.forEach((p) => { const u = (t * 0.3 + p.o) % 1; p.c.getPoint(u, p.m.position); p.m.scale.setScalar(Math.sin(u * Math.PI) + 0.001); });
    },
  };
};

/* ------------------------------------------------ 10. reading room */
const reading: Maker = () => {
  const g = new THREE.Group(), b = new Batch();
  shell(b, "#b83a52", "#e0a45c", "#a83248");
  const r = rng(77), cols = ["#ffc879", "#2f8fa3", "#fff0e2", "#19856a", "#5b2a6e", "#e8683a", "#1f4e7a"];
  b.box(5.7, 0.08, 0.44, "#5b1f2c", 0, 0.1, -2.02);
  for (let s = 0; s < 4; s++) {
    const y = 0.18 + s * 0.76;
    b.box(5.7, 0.06, 0.44, "#5b1f2c", 0, y + 0.68, -2.02);
    let x = -2.72;
    while (x < 2.7) {
      const w = 0.07 + r() * 0.09, h = 0.4 + r() * 0.2;
      if (r() > 0.07) b.box(w - 0.01, h, 0.28, cols[(r() * 7) | 0], x + w / 2, y, -2.0, r() > 0.92 ? [0, 0, 0.14] : undefined);
      x += w;
    }
  }
  for (const x of [-2.86, -0.95, 0.95, 2.86]) b.box(0.08, 3.12, 0.46, "#5b1f2c", x, 0.1, -2.02);
  rug(b, 3.4, 1.7, "#1f4e7a", "#ffc879", 0.1, 0.8);
  // round desk and the librarian
  b.cyl(0.95, 0.85, 0.82, "#7a2b3a", 0.1, 0, 0.35, undefined, 40).cyl(1.02, 1.02, 0.07, "#ffc879", 0.1, 0.82, 0.35, undefined, 40).blob(2.8, 2.4, 0.1, 0.35);
  const bot = new THREE.Group(), q = new Batch();
  q.soft(0.52, 0.5, 0.42, "#fff0e2", 0, 0, 0, 0.14).box(0.2, 0.12, 0.02, "#e8683a", 0, 0.18, 0.21).cyl(0.06, 0.06, 0.1, "#5b1f2c", 0, 0.48, 0);
  q.build(bot);
  const head = new THREE.Group(), h = new Batch();
  h.soft(0.62, 0.44, 0.44, "#fff0e2", 0, 0, 0, 0.16).soft(0.5, 0.28, 0.03, "#2a1420", 0, 0.08, 0.215, 0.012).cyl(0.012, 0.012, 0.18, "#5b1f2c", 0, 0.43, 0).ball(0.05, "#e8683a", 0, 0.64, 0);
  for (const s of [-1, 1]) h.cyl(0.09, 0.09, 0.06, "#e8683a", s * 0.33, 0.19, 0, [0, 0, F]);
  h.build(head);
  const eyes = [-0.12, 0.12].map((x) => { const e = mesh(new THREE.CapsuleGeometry(0.035, 0.05, 4, 10), glow("#8ff0ff", 1.3), x, 0.22, 0.235, false); head.add(e); return e; });
  head.position.y = 0.56;
  bot.add(head);
  bot.position.set(0.1, 0.89, 0.1);
  g.add(bot);
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(), ab = new Batch(); ab.soft(0.1, 0.36, 0.1, "#fff0e2", 0, -0.36, 0, 0.05).ball(0.075, "#e8683a", 0, -0.38, 0); ab.build(a); a.position.set(s * 0.31, 0.42, 0.03); bot.add(a); return a; });
  // the book it fetches
  const book = new THREE.Group(), bk = new Batch();
  bk.box(0.3, 0.05, 0.4, "#19856a", 0, 0, 0).box(0.28, 0.035, 0.38, "#fff8ec", 0.012, 0.008, 0);
  bk.build(book);
  g.add(book);
  // speech bubbles
  const bubble = (fill: string, ink: string, right: boolean) => canvasTex(256, 128, (c) => {
    c.fillStyle = fill; c.beginPath(); c.roundRect(8, 8, 240, 88, 30); c.fill(); c.beginPath(); c.moveTo(right ? 196 : 60, 90); c.lineTo(right ? 224 : 32, 122); c.lineTo(right ? 160 : 96, 90); c.fill();
    c.fillStyle = ink; c.beginPath(); c.roundRect(36, 32, right ? 150 : 180, 12, 6); c.fill(); c.beginPath(); c.roundRect(36, 58, right ? 110 : 130, 12, 6); c.fill();
  });
  const bub = [bubble("#ffc879", "#7a2b3a", true), bubble("#ffffff", "#a8324a", false)].map((m) => { const o = mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshBasicMaterial({ map: m, transparent: true, toneMapped: false }), 0, 0, 0, false); g.add(o); return o; });
  // armchair and lamp
  b.soft(0.9, 0.42, 0.8, "#1f4e7a", -2.15, 0.08, 0.5, 0.12, [0, 0.5, 0]).soft(0.9, 0.85, 0.22, "#1f4e7a", -2.32, 0.14, 0.2, 0.1, [0, 0.5, 0]).blob(1.5, 1.4, -2.15, 0.5);
  b.cyl(0.02, 0.02, 1.8, "#ffc879", -2.65, 0, -0.9).cyl(0.18, 0.2, 0.05, "#ffc879", -2.65, 0, -0.9).cyl(0.14, 0.28, 0.3, "#ffe7bd", -2.65, 1.75, -0.9);
  for (let i = 0; i < 6; i++) b.box(0.36, 0.07, 0.28, cols[i], 2.35, i * 0.07, 0.7, [0, i * 0.35, 0]);
  b.blob(0.9, 0.8, 2.35, 0.7);
  plant(b, 2.5, -0.9, 1, "#ffc879");
  b.build(g);
  return {
    group: g,
    light: { color: "#ffd7a0", at: [0, 2.7, 0.8], power: 24 },
    nook: [-2.12, 0.5, 0.6, 0.6],
    tick(t) {
      const u = (t * 0.14) % 1;
      const out = u < 0.4 ? smooth(u / 0.4) : u > 0.8 ? 1 - smooth((u - 0.8) / 0.2) : 1;
      book.position.set(lerp(1.4, 0.35, out), lerp(2.2, 1.35, out) + Math.sin(out * Math.PI) * 0.3, lerp(-1.7, 0.62, out));
      book.rotation.set(lerp(F, 0.5, out), lerp(0, -0.3, out), 0);
      head.rotation.y = lerp(0.7, 0, out) + Math.sin(t * 0.8) * 0.12;
      head.rotation.x = out * 0.12;
      arms[0].rotation.x = -0.4 - out * 0.9; arms[1].rotation.x = -0.5 - out * 1.0 + Math.sin(t * 3) * 0.05;
      const bl = (t % 3.7) < 0.12 ? 0.1 : 1;
      eyes.forEach((e) => (e.scale.y = bl));
      [0, 1].forEach((i) => { const a = clamp((u - (i ? 0.45 : 0.05)) * 14) * clamp((0.95 - u) * 14); bub[i].scale.setScalar(Math.max(0.001, a)); bub[i].position.set(i ? 1.25 : -1.15, (i ? 1.95 : 2.3) + Math.sin(t + i) * 0.03, 0.5); });
    },
  };
};

export const ROOMS: Maker[] = [film, records, plantFloor, workshop, wetRoom, shop, trading, gym, wiring, reading];
