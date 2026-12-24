import * as THREE from "three";
import { rng } from "./random";
import { BLANK, CHAT, DOC, HR, OPEN, PEN, chat, hr, letter, pageCell, pages, paperRect, papers, plan, row, type Rect } from "./print";

/** One sheet for every report in the first project. The same sheets build every picture after it. */
const N = 122;
const VIEW = 10; // height of the view in world units at z = 0
const FOV = 26;
const DIST = VIEW / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
const WALL = -1.7;
const A4 = Math.SQRT2;

interface Box { w: number; h: number; W: number; tall: boolean }
interface Place { x: number; y: number; z: number; rx?: number; ry?: number; rz?: number; w: number; h: number; r: Rect; tint?: string; curl?: number }
interface Scene { tex: string; pose: [number, number, number]; /** Flying free of the wall, so the shadow falls further away. */ free?: boolean; loose: number; lay: (b: Box) => Place[] }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const fit = (b: Box, aspect: number) => { const w = Math.min(b.w, b.h * aspect); return { w, h: w / aspect }; };

/** Cuts a picture into tiles and hangs them in place, a hair apart. */
function tiles(x: number, y: number, w: number, h: number, cols: number, rows: number, r: Rect, gap = 0.005): Place[] {
  const q = rng(cols * 31 + rows), out: Place[] = [], cw = w / cols, ch = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++)
    out.push({ x: x - w / 2 + (i + 0.5) * cw, y: y + h / 2 - (j + 0.5) * ch, z: q() * 0.03, w: cw - gap, h: ch - gap, r: [r[0] + (i / cols) * r[2], r[1] + (j / rows) * r[3], r[2] / cols, r[3] / rows] });
  return out;
}
/** Any sheet a picture does not need waits flat behind it. */
const rest = (list: Place[], x = 0, y = 0): Place[] => {
  while (list.length < N) list.push({ x, y, z: -0.25 - (N - list.length) * 0.004, w: 0.5, h: 0.7, r: paperRect(list.length % 8) });
  return list;
};
const picture = (tex: string, aspect: number, panels = 1, cols = 15, rows = 8, pose: [number, number, number] = [0.02, -0.13, 0]): Scene => ({
  tex, pose, loose: 0.1,
  lay: (b) => {
    const gap = panels > 1 ? 0.045 : 0, whole = aspect * panels * (1 + gap * (panels - 1)), f = fit(b, whole), pw = (f.w / (1 + gap * (panels - 1))) / panels;
    return rest(Array.from({ length: panels }, (_, k) => tiles(-f.w / 2 + pw / 2 + k * (pw + (panels > 1 ? (f.w - pw * panels) / (panels - 1) : 0)), 0, pw, f.h, cols, rows, [k / panels, 0, 1 / panels, 1])).flat(), -f.w / 2 + pw / 2);
  },
});

const plant = picture("plan", 1800 / 1100, 1, 15, 8, [-0.82, 0, 0.32]);

/** One layout for each stop on the page, top to bottom. */
const SCENES: Scene[] = [
  { // everything everywhere
    tex: "paper", pose: [0, 0, 0], free: true, loose: 1,
    lay: (b) => {
      const r = rng(21), W = b.tall ? b.W * 1.1 : b.w * 1.3, H = b.tall ? b.h * 1.15 : 10.5, s = b.tall ? 0.72 : 1;
      return Array.from({ length: N }, (_, i) => {
        const u = ((i * 0.618034) % 1), v = ((i * 0.754878) % 1), k = s * (0.92 + r() * 0.5);
        return { x: (u - 0.5) * W + (b.tall ? 0 : b.w * 0.06) + (r() - 0.5) * 0.5, y: (v - 0.5) * H + (r() - 0.5) * 0.6, z: -1.2 + r() * 3.4, rx: (r() - 0.5) * 1.3, ry: (r() - 0.5) * 1.5, rz: (r() - 0.5) * 2.4, w: k, h: k * A4, r: paperRect(i % 8), curl: (r() - 0.4) * 0.7 };
      });
    },
  },
  { // sorted into five departments, still on paper
    tex: "paper", pose: [0, -0.16, 0], loose: 0.35,
    lay: (b) => {
      const r = rng(4), cw = b.w / 5, w = Math.min(cw * 0.88, (b.h * 0.42) / A4), h = w * A4, per = Math.ceil(N / 5), step = (b.h - h) / per;
      return Array.from({ length: N }, (_, i) => {
        const c = i % 5, k = Math.floor(i / 5);
        return { x: (c - 2) * cw + (r() - 0.5) * 0.07, y: b.h / 2 - h / 2 - k * step, z: -0.5 + k * 0.05, rx: -0.03, rz: (r() - 0.5) * 0.05, w, h, r: paperRect((c * 3 + k) % 8), curl: 0.06 };
      });
    },
  },
  { // thirteen of them become one page, the rest wait in the drawer
    tex: "hr", pose: [0.02, -0.13, 0], loose: 0.15,
    lay: (b) => {
      const f = fit({ ...b, h: b.h * 0.8 }, 2000 / 1290), y = b.h / 2 - f.h / 2, out: Place[] = [];
      HR.forEach(([x, v, w, h], i) => out.push({ x: -f.w / 2 + (x + w / 2) * f.w, y: y + f.h / 2 - (v + h / 2) * f.h, z: 0.5, w: w * f.w - 0.05, h: h * f.h - 0.05, r: HR[i] }));
      const n = N - 13, h = Math.min(1.25, b.h * 0.2);
      for (let i = 0; i < n; i++) out.push({ x: lerp(-f.w / 2 + 0.3, f.w / 2 - 0.3, i / (n - 1)), y: y - f.h / 2 - 0.3 - h / 2 + Math.sin(i * 2.1) * 0.02, z: -0.4, ry: -1.02, w: h * 0.78, h, r: BLANK, tint: i % 9 === 4 ? "#ccd6f8" : "#ffffff" });
      return out;
    },
  },
  { // fourteen pages; one with thirteen sheets, the others with eight, and a few still open
    tex: "pages", pose: [0.02, -0.13, 0], loose: 0.12,
    lay: (b) => {
      const cols = b.tall ? 4 : 5, rows = b.tall ? 4 : 3, gx = 0.2, a = 480 / 340, pw = Math.min((b.w - gx * (cols - 1)) / cols, ((b.h - gx * (rows - 1)) / rows) * a), ph = pw / a, out: Place[] = [];
      const at = (p: number) => [((p % cols) - (cols - 1) / 2) * (pw + gx), ((rows - 1) / 2 - Math.floor(p / cols)) * (ph + gx)];
      for (let p = 0; p < 14; p++) {
        const [x, y] = at(p), c = pageCell(p);
        if (p) out.push(...tiles(x, y, pw, ph, 4, 2, c));
        else HR.forEach(([u, v, w, h]) => out.push({ x: x - pw / 2 + (u + w / 2) * pw, y: y + ph / 2 - (v + h / 2) * ph, z: 0, w: w * pw - 0.012, h: h * ph - 0.012, r: [c[0] + u * c[2], c[1] + v * c[3], w * c[2], h * c[3]] }));
      }
      const [x, y] = at(14);
      for (let i = 0; out.length < N; i++) out.push({ x: x - pw * 0.24 + i * pw * 0.12, y: y + (i % 2) * 0.06, z: i * 0.05, rz: 0.24 - i * 0.12, w: (ph * 0.86) / A4, h: ph * 0.86, r: OPEN });
      return out;
    },
  },
  { ...plant, free: true, lay: (b) => plant.lay({ ...b, w: b.w * 0.88 }) },
  { // documents on one side, the answer on the other
    tex: "chat", pose: [0.02, -0.13, 0], loose: 0.12,
    lay: (b) => {
      const f = fit(b, 1.5), cw = f.h * (1000 / 1010), out = tiles(-f.w / 2 + cw / 2, 0, cw, f.h, 10, 10, CHAT), n = N - out.length, w = f.w - cw - 0.35, h = w * A4;
      for (let i = 0; i < n; i++) out.push({ x: f.w / 2 - w / 2, y: Math.sin(i * 1.7) * 0.03, z: -0.3 + i * 0.012, rz: i === n - 1 ? 0.03 : Math.sin(i * 2.4) * 0.05, w, h, r: DOC, curl: 0.08 });
      return out;
    },
  },
  picture("ideal", 1.6),
  picture("store", 1.6),
  picture("pipes", 935 / 524),
  { // sixty-one candles: a body and a wick each
    tex: "paper", pose: [0, -0.2, 0], loose: 0.3,
    lay: (b) => {
      const r = rng(83), out: Place[] = [], c: number[][] = [];
      let p = 0, d = 0.2;
      for (let i = 0; i < N / 2; i++) { if (i % 8 === 0) d = (r() - 0.42) * 0.9; const o = p; p += d * 0.6 + (r() - 0.5) * 1.1; c.push([o, p, Math.max(o, p) + r() * 0.5, Math.min(o, p) - r() * 0.5]); }
      const lo = Math.min(...c.map((k) => k[3])), hi = Math.max(...c.map((k) => k[2])), H = b.h * 0.86, Y = (v: number) => ((v - lo) / (hi - lo) - 0.5) * H, step = b.w / c.length;
      c.forEach(([o, e, h, l], i) => {
        const x = (i - (c.length - 1) / 2) * step, tint = e >= o ? PEN : "#15191c";
        out.push({ x, y: (Y(o) + Y(e)) / 2, z: 0.08, w: step * 0.72, h: Math.max(0.05, Math.abs(Y(o) - Y(e))), r: BLANK, tint }, { x, y: (Y(h) + Y(l)) / 2, z: 0, w: 0.03, h: Y(h) - Y(l), r: BLANK, tint });
      });
      return out;
    },
  },
  picture("branch", 1440 / 860),
  picture("grind", 640 / 1385, 3, 5, 8),
  picture("marwi", 720 / 1280, 4, 5, 6),
  ...[0, 1].map((): Scene => ({ // all done: one straight pile
    tex: "letter", pose: [-0.62, 0.1, 0.24], free: true, loose: 0.2,
    lay: (b) => {
      const r = rng(9), h = Math.min(b.h * 0.92, b.w * 1.2), w = h / A4;
      return Array.from({ length: N }, (_, i) => ({ x: (r() - 0.5) * 0.04, y: (r() - 0.5) * 0.04, z: -1 + i * 0.011, rz: i === N - 1 ? -0.05 : (r() - 0.5) * 0.02, w, h, r: i === N - 1 ? [0, 0, 1, 1] : [0.01, 0.9, 0.05, 0.05], curl: i === N - 1 ? 0.05 : 0 }));
    },
  })),
];
export const STOPS = SCENES.length;

const PHOTOS: Record<string, string[]> = {
  ideal: ["ideal-open"], store: ["store-inside"], pipes: ["pipes-open"], branch: ["branch-canvas"],
  grind: ["grind-full", "grind-prog", "grind-sess"], marwi: ["marwi-poster", "marwi-dusk", "marwi-house", "marwi-camp"],
};
const DRAWN: Record<string, () => HTMLCanvasElement> = { paper: papers, hr, pages, plan, chat, letter };
const picked = (name: string) => PHOTOS[name].map((f) => `/media/${f}.webp`);

export class Sheets {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  private table = new THREE.Group();
  private im: THREE.InstancedMesh;
  private mat = new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide });
  private maps = { a: { value: null as THREE.Texture | null }, b: { value: null as THREE.Texture | null } };
  private rect: THREE.InstancedBufferAttribute;
  private which: THREE.InstancedBufferAttribute;
  private curl: THREE.InstancedBufferAttribute;
  private tex = new Map<string, THREE.Texture>();
  private white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  private lays: Place[][] = [];
  private rnd: { d: number; ax: number; ay: number; az: number; o: number }[] = [];
  private push = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  private ptr = { x: 99, y: 99, vx: 0, vy: 0, nx: 0, ny: 0, sx: 0, sy: 0 };
  private last = 0;
  private w = 0;
  private h = 0;
  private box: Box = { w: 1, h: 1, W: 1, tall: false };

  constructor(canvas: HTMLCanvasElement, private still: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.white.needsUpdate = true;

    const sun = new THREE.DirectionalLight("#fffaf2", 2.35);
    sun.position.set(-7, 10, 15);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 9, bottom: -9, near: 2, far: 40 });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.02;
    sun.shadow.bias = -0.0006;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ color: "#1b2a3c", opacity: 0.26 }));
    wall.position.z = WALL;
    wall.receiveShadow = true;
    this.scene.add(sun, new THREE.HemisphereLight("#f4f8ff", "#dfe3e6", 1.42), wall, this.table);
    this.cam.position.z = DIST;

    const g = new THREE.PlaneGeometry(1, 1, 8, 4);
    this.rect = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.which = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    this.curl = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    g.setAttribute("iRect", this.rect);
    g.setAttribute("iWhich", this.which);
    g.setAttribute("iCurl", this.curl);
    this.mat.onBeforeCompile = (s) => {
      s.uniforms.uA = this.maps.a;
      s.uniforms.uB = this.maps.b;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 iRect; attribute float iWhich, iCurl; varying vec2 vAt; varying float vWhich;")
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal.x -= 2. * iCurl * position.x;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += iCurl * position.x * position.x; vAt = vec2(iRect.x + uv.x * iRect.z, 1. - iRect.y - (1. - uv.y) * iRect.w); vWhich = iWhich;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uA, uB; varying vec2 vAt; varying float vWhich;")
        .replace("#include <map_fragment>", "vec4 pa = texture2D(uA, vAt), pb = texture2D(uB, vAt); diffuseColor *= vec4((vWhich < .5 ? pa : pb).rgb, 1.);");
    };
    this.im = new THREE.InstancedMesh(g, this.mat, N);
    this.im.setColorAt(0, new THREE.Color("#fff"));
    this.im.castShadow = this.im.receiveShadow = true;
    this.im.frustumCulled = false;
    this.table.add(this.im);
    const r = rng(77);
    this.rnd = Array.from({ length: N }, () => ({ d: r(), ax: r() - 0.5, ay: r() - 0.5, az: r(), o: r() * 6.28 }));
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  }

  /** Draws or loads a picture the first time a nearby stop asks for it. */
  private texture(name: string) {
    const have = this.tex.get(name);
    if (have) return have;
    const make = (src: TexImageSource) => {
      const t = new THREE.Texture(src as HTMLCanvasElement);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      this.tex.set(name, t);
      return t;
    };
    if (DRAWN[name]) return make(DRAWN[name]());
    this.tex.set(name, this.white);
    Promise.all(picked(name).map((src) => { const m = new Image(); m.src = src; return m.decode().then(() => m); })).then((l) => make(l.length > 1 ? row(l) : l[0])).catch(() => {});
    return this.white;
  }

  resize(w: number, h: number) {
    if (!w || !h || (w === this.w && h === this.h)) return;
    this.w = w; this.h = h;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.setSize(w, h, false);
    const a = w / h, W = VIEW * a, tall = a < 0.95;
    this.cam.aspect = a;
    this.box = tall ? { w: W * 0.9, h: VIEW * 0.4, W, tall } : { w: Math.min(W * 0.52, 12), h: VIEW * 0.76, W, tall };
    // move the picture beside the text, or above it on a phone, by shifting the lens
    this.cam.setViewOffset(w, h, tall ? 0 : -w * 0.2, tall ? h * 0.2 : -h * 0.025, w, h);
    this.cam.updateProjectionMatrix();
    this.lays = SCENES.map((s) => s.lay(this.box));
  }

  pointer(nx: number, ny: number) {
    const W = VIEW * this.cam.aspect, x = (nx / 2) * W - (this.box.tall ? 0 : W * 0.2), y = (-ny / 2) * VIEW - (this.box.tall ? VIEW * 0.2 : -VIEW * 0.025), p = this.ptr;
    if (p.x < 90) { p.vx += x - p.x; p.vy += y - p.y; }
    p.x = x; p.y = y; p.nx = nx; p.ny = ny;
  }

  private m4 = new THREE.Matrix4();
  private pos = new THREE.Vector3();
  private qa = new THREE.Quaternion();
  private qb = new THREE.Quaternion();
  private qf = new THREE.Quaternion();
  private eu = new THREE.Euler();
  private sc = new THREE.Vector3();
  private axis = new THREE.Vector3();
  private col = new THREE.Color();

  render(s: number, t: number) {
    if (!this.lays.length) return;
    const dt = clamp(t - this.last, 0.001, 0.05), k = Math.min(STOPS - 2, Math.floor(s)), A = SCENES[k], B = SCENES[k + 1], a = this.lays[k], b = this.lays[k + 1];
    this.last = t;
    const e = this.still ? (s - k < 0.5 ? 0 : 1) : clamp((s - k - 0.2) / 0.6);
    this.maps.a.value = this.texture(A.tex);
    this.maps.b.value = this.texture(B.tex);
    if (k + 2 < STOPS && e > 0.5) this.texture(SCENES[k + 2].tex);

    const p = this.ptr, u = smooth(e), loose = lerp(A.loose, B.loose, u), life = this.still ? 0 : 1;
    p.sx += (p.nx - p.sx) * Math.min(1, dt * 4); p.sy += (p.ny - p.sy) * Math.min(1, dt * 4);
    this.table.rotation.set(lerp(A.pose[0], B.pose[0], u) + p.sy * 0.045 * life, lerp(A.pose[1], B.pose[1], u) + p.sx * 0.07 * life, lerp(A.pose[2], B.pose[2], u));
    this.table.position.z = lerp(A.free ? 0 : -0.8, B.free ? 0 : -0.8, u);

    for (let i = 0; i < N; i++) {
      const f = a[i], g = b[i], r = this.rnd[i], q = clamp(e * 1.75 - r.d * 0.75), v = smooth(q), air = Math.sin(q * Math.PI), o = this.push[i], first = q < 0.5, now = first ? f : g;
      const drift = life * lerp(A.loose === 1 ? 1 : 0, B.loose === 1 ? 1 : 0, v);
      const x = lerp(f.x, g.x, v) + r.ax * air * 2.6 + Math.sin(t * 0.32 + r.o) * 0.16 * drift, y = lerp(f.y, g.y, v) + r.ay * air * 2.2 + Math.sin(t * 0.41 + r.o * 2) * 0.2 * drift, z = lerp(f.z, g.z, v) + air * (1.1 + r.az * 2.6);
      // a hand passing over the paper
      const d2 = (x + o.x - p.x) ** 2 + (y + o.y - p.y) ** 2, near = life * Math.exp(-d2 / 1.5);
      o.vx += (p.vx * near * 26 * loose - o.x * 14 - o.vx * 3.4) * dt; o.vy += (p.vy * near * 26 * loose - o.y * 14 - o.vy * 3.4) * dt; o.vz += (near * 5.5 * (0.35 + loose) - o.z * 16 - o.vz * 6) * dt;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      this.pos.set(x + o.x, y + o.y, z + o.z);
      this.qa.setFromEuler(this.eu.set((f.rx ?? 0) + Math.sin(t * 0.37 + r.o) * 0.1 * drift, (f.ry ?? 0) + Math.cos(t * 0.29 + r.o) * 0.14 * drift, f.rz ?? 0));
      this.qb.setFromEuler(this.eu.set(g.rx ?? 0, g.ry ?? 0, g.rz ?? 0));
      this.qa.slerp(this.qb, v);
      // turn over on the way: the old print leaves, the new one arrives
      this.qf.setFromAxisAngle(this.axis.set(0.35 + r.ax, 1, r.ay * 0.5).normalize(), (first ? v : v - 1) * Math.PI);
      this.qa.multiply(this.qf);
      this.qf.setFromEuler(this.eu.set(-o.vy * 0.05, o.vx * 0.05, 0));
      this.qa.multiply(this.qf);
      this.m4.compose(this.pos, this.qa, this.sc.set(lerp(f.w, g.w, v), lerp(f.h, g.h, v), 1));
      this.im.setMatrixAt(i, this.m4);
      this.im.setColorAt(i, this.col.set(now.tint ?? "#ffffff"));
      this.rect.setXYZW(i, ...now.r);
      this.which.setX(i, first ? 0 : 1);
      this.curl.setX(i, lerp(f.curl ?? 0, g.curl ?? 0, v) + air * r.ax * 0.9);
    }
    p.vx *= 0.6; p.vy *= 0.6;
    this.im.instanceMatrix.needsUpdate = this.im.instanceColor!.needsUpdate = this.rect.needsUpdate = this.which.needsUpdate = this.curl.needsUpdate = true;
    this.r.render(this.scene, this.cam);
  }

  dispose() {
    this.tex.forEach((t) => t.dispose());
    this.im.geometry.dispose();
    this.im.dispose();
    this.mat.dispose();
    this.r.dispose();
  }
}
