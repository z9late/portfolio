import * as THREE from "three";
import { Batch, PITCH, RD, RH, SLAB, canvasTex, clamp, easeOutBack, glow, lerp, mesh, rng, sea, smooth, soak, soakRoom, solidOut } from "./kit";
import { garden, makeBoat, makeBubbles, makeDiver, makeGrass, makeJellies, makeRays, makeSchools, makeShore, makeSurface, makeTurtle, pinnacle, type Turtle } from "./sea";
import { ROOMS, type Room } from "./rooms";

const F = Math.PI / 2;
const CX = 3.25; // centre of each column of rooms
const HW = 6.85; // half the width of the house
const FRONT = RD / 2; // the plane the windows sit on
const GROUND = 4.6;
const TOP = GROUND + SLAB + 5 * PITCH;
/** The waterline: the roof is dry, everything else is a dive. */
const LEVEL = TOP - 0.17;
/** Order the camera visits the rooms: side to side, then one floor down. */
const SIDE = [-1, 1, 1, -1, -1, 1, 1, -1, -1, 1];
export const STOPS = 13; // hero, ten rooms, about, contact
const roomY = (i: number) => GROUND + SLAB + (4 - Math.floor(i / 2)) * PITCH;

/* ---------------------------------------------------------- water, by stop */
const WATER: [number, string, string, string, string, number, string, number][] = [
  // stop, top, middle, bottom, sun colour, sun power, fill colour, fill power
  [0, "#5fdedb", "#35c4d0", "#22a3c6", "#fff0d2", 3.0, "#d2fbff", 1.6],
  [2, "#58d8d9", "#2fb7cd", "#1f98c1", "#f4fbe4", 2.8, "#c4f6ff", 1.55],
  [3, "#4bcdd6", "#2aa9c8", "#1a89b8", "#e6fbf0", 2.6, "#b6f0ff", 1.5],
  [4, "#2090bd", "#106496", "#0b4b80", "#cdf4ff", 2.2, "#9fdcff", 1.35],
  [6, "#136b9f", "#0b4a7e", "#073663", "#a9e2ff", 1.6, "#7fc0f0", 1.15],
  [8, "#0b4778", "#073259", "#042245", "#8ccaff", 1.15, "#6aa4e0", 0.95],
  [10, "#08305c", "#052247", "#031533", "#86b4ff", 0.95, "#5f8ed4", 0.85],
  [12, "#0a3a68", "#05244c", "#031430", "#a9c4ff", 0.95, "#86aeea", 1.05],
];
const seaC = WATER.map((k) => [k[1], k[2], k[3], k[4], k[6]].map((c) => new THREE.Color(c)));
const out = Array.from({ length: 5 }, () => new THREE.Color());
function water(s: number) {
  let i = 0;
  while (i < WATER.length - 2 && s > WATER[i + 1][0]) i++;
  const u = clamp((s - WATER[i][0]) / (WATER[i + 1][0] - WATER[i][0]));
  out.forEach((c, j) => c.copy(seaC[i][j]).lerp(seaC[i + 1][j], u));
  return { c: out, sun: lerp(WATER[i][5], WATER[i + 1][5], u), fill: lerp(WATER[i][7], WATER[i + 1][7], u) };
}

/* ---------------------------------------------------------- textures */
const stone = () => {
  const t = canvasTex(512, 512, (g) => {
    const r = rng(3);
    g.fillStyle = "#e9c6a6";
    g.fillRect(0, 0, 512, 512);
    const tones = ["#f7dcc0", "#f3d2b4", "#fbe6cf", "#eec6a8", "#f6cfb6", "#f9dfc8"];
    for (let y = 0; y < 512; y += 32) {
      let x = -((y / 32) % 2) * 26;
      while (x < 512) {
        const w = 40 + r() * 46;
        g.fillStyle = tones[(r() * tones.length) | 0];
        g.beginPath();
        g.roundRect(x + 1.5, y + 1.5, Math.min(w, 512 - x) - 3, 29, 5);
        g.fill();
        if (r() > 0.6) { g.fillStyle = "rgba(190,110,90,.14)"; g.beginPath(); g.arc(x + w * r(), y + 6 + r() * 18, 2 + r() * 4, 0, 7); g.fill(); }
        x += w;
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.24, 0.24);
  return t;
};

/** One shutter leaf: a star lattice above, a carved panel below. Also returns the holes as a light mask. */
function shutter(base: string, dark: string, light: string) {
  const W = 256, H = 560;
  const paintLeaf = (g: CanvasRenderingContext2D, mask: boolean) => {
    g.fillStyle = mask ? "#000" : base;
    g.fillRect(0, 0, W, H);
    if (!mask) {
      g.fillStyle = dark; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 6, W, 6); g.fillRect(0, 0, 5, H); g.fillRect(W - 5, 0, 5, H);
      g.fillStyle = light; g.fillRect(8, 8, W - 16, 4); g.fillRect(8, 8, 4, H - 16);
    }
    const x0 = 24, x1 = W - 24, y0 = 26, y1 = 372;
    // pointed arch opening
    const arch = () => { g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0 + 92); g.quadraticCurveTo(x0 + 6, y0 + 26, W / 2, y0); g.quadraticCurveTo(x1 - 6, y0 + 26, x1, y0 + 92); g.lineTo(x1, y1); g.closePath(); };
    g.save();
    arch(); g.clip();
    g.fillStyle = mask ? "#fff" : dark; g.fillRect(0, 0, W, H);
    g.strokeStyle = mask ? "#000" : base; g.fillStyle = mask ? "#000" : light;
    const st = 26;
    g.lineWidth = 6;
    for (let y = y0 - st; y < y1 + st; y += st) for (let x = x0 - st; x < x1 + st; x += st) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + st, y + st); g.moveTo(x + st, y); g.lineTo(x, y + st); g.stroke();
      g.save(); g.translate(x + st / 2, y + st / 2);
      for (let k = 0; k < 2; k++) { g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); }
      g.restore();
    }
    g.restore();
    if (mask) return;
    g.lineWidth = 7; g.strokeStyle = light; arch(); g.stroke();
    // carved lower panel
    g.lineWidth = 5; g.strokeStyle = dark; g.strokeRect(26, 398, W - 52, 134);
    g.strokeStyle = light; g.strokeRect(34, 406, W - 68, 118);
    g.save(); g.translate(W / 2, 465); g.fillStyle = dark;
    for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -28, 9, 22, 0, 0, 7); g.fill(); }
    g.fillStyle = light; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore();
  };
  return new THREE.MeshStandardMaterial({
    map: canvasTex(W, H, (g) => paintLeaf(g, false)),
    emissiveMap: canvasTex(W, H, (g) => paintLeaf(g, true)),
    emissive: new THREE.Color("#ffb14a"),
    emissiveIntensity: 0,
    roughness: 0.7,
  });
}

/* ---------------------------------------------------------- bits and pieces */
/** The hatchling hiding in every room. */
function makeHatchling() {
  const g = new THREE.Group(), turtle = makeTurtle();
  turtle.g.scale.setScalar(0.92);
  const hit = mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, false);
  turtle.g.rotation.order = "YXZ";
  g.add(turtle.g, hit);
  return { g, turtle, hit, hop: 0 };
}

export interface HouseFrame { top: string; mid: string; bottom: string; night: number; line: number; metres: number; s: number }
export interface HouseEvents {
  onFrame(f: HouseFrame): void;
  onTurtle(room: number): void;
  onReady(): void;
}

export class House {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(28, 1, 1, 220);
  private sun = new THREE.DirectionalLight("#fff", 3);
  private fill = new THREE.HemisphereLight("#fff", "#c98a6a", 1.5);
  private lamps = [0, 1].map(() => new THREE.PointLight("#fff", 0, 11, 1.7));
  private doorLight = new THREE.PointLight("#ffb14a", 0, 16, 1.6);
  private floors: THREE.Group[] = [];
  private roof = new THREE.Group();
  private rooms: (Room & { y: number; x: number; open: number; leaves: [THREE.Group, THREE.Group][] })[] = [];
  private babies: ReturnType<typeof makeHatchling>[] = [];
  private woods: THREE.MeshStandardMaterial[] = [];
  private reef = new THREE.MeshBasicMaterial({ color: "#fff" });
  private reefFar = new THREE.MeshBasicMaterial({ color: "#fff" });
  /** Everything at the waterline turns with the camera so the line stays level. */
  private line = new THREE.Group();
  private surface = makeSurface();
  private boat = makeBoat();
  private shore = makeShore();
  private rays = makeRays(LEVEL);
  private bubbles = makeBubbles(LEVEL);
  private schools = makeSchools(LEVEL);
  private jellies = makeJellies();
  private guide = makeTurtle();
  private guideAt = { x: 0, y: 0, vx: 0.2, vy: 0, on: false };
  private others: { t: Turtle; y: number; r: number; o: number; v: number }[] = [];
  private diver = makeDiver();
  private diverAt = { x: 0, y: 0, vx: 0.2, vy: 0, on: false };
  private mouth = new THREE.Vector3();
  private clouds: THREE.Group[] = [];
  private cloudMat = new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#ffd9b8", emissiveIntensity: 0.4 });
  private birds: { g: THREE.Group; l: THREE.Object3D; r: THREE.Object3D; o: number }[] = [];
  private cloths: THREE.Object3D[] = [];
  private w = 1;
  private h = 1;
  private px = 0;
  private py = 0;
  private mx = 0;
  private my = 0;
  private s = 0;
  private born = -1;
  private frame = 0;
  private slow = 0;
  private dpr: number;
  private last = 0;
  private dusk = new THREE.Color("#3b3f86");
  private stroke = 0;
  private dolly = 0;
  private dollyTo = 0;

  constructor(private canvas: HTMLCanvasElement, private ev: HouseEvents, private still: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.r.toneMappingExposure = 1.02;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.shadowMap.autoUpdate = false;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.build();
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  }

  private build() {
    const { scene } = this;
    this.sun.position.set(-17, 34, 30);
    this.sun.target.position.set(0, 12, 0);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 19; sc.bottom = -17; sc.near = 8; sc.far = 80;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.bias = -0.0004;
    this.doorLight.position.set(0, 2.6, 8.5);
    scene.add(this.sun, this.sun.target, this.fill, ...this.lamps, this.doorLight);

    sea.level.value = LEVEL;
    soak(solidOut);
    const wall = soak(new THREE.MeshStandardMaterial({ map: stone(), roughness: 0.95 }));
    this.woods = [
      shutter("#13877d", "#073c3b", "#4cc3b0"),
      shutter("#a4572a", "#4a1f10", "#e39a55"),
      shutter("#2a6fae", "#10305c", "#74b4e4"),
      shutter("#4a8a3c", "#1c4420", "#9ccb68"),
    ];
    this.woods.forEach((w) => soak(w));
    const trim = [["#13877d", "#0b5c57", "#4cc3b0"], ["#a4572a", "#6d3216", "#e39a55"], ["#2a6fae", "#17457a", "#74b4e4"], ["#4a8a3c", "#2b5c28", "#9ccb68"]];

    /* floors */
    for (let f = 0; f < 5; f++) {
      const g = new THREE.Group();
      const sh = new THREE.Shape();
      sh.moveTo(-HW, -SLAB).lineTo(HW, -SLAB).lineTo(HW, RH).lineTo(-HW, RH).closePath();
      for (const x of [-CX, CX]) {
        const p = new THREE.Path();
        p.moveTo(x - 2.75, 0.02).lineTo(x - 2.75, 3.2).lineTo(x + 2.75, 3.2).lineTo(x + 2.75, 0.02).closePath();
        sh.holes.push(p);
      }
      const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
      fg.translate(0, f * 0.7, 0); // vary the stone from floor to floor
      const uv = fg.attributes.uv, pos = fg.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) + f * 1.7, pos.getY(i));
      fg.translate(0, -f * 0.7, FRONT);
      g.add(mesh(fg, wall));
      for (const s of [-1, 1]) {
        const side = new THREE.BoxGeometry(0.58, PITCH, RD);
        const su = side.attributes.uv;
        for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) * RD, su.getY(i) * PITCH);
        g.add(mesh(side, wall, s * (HW - 0.29), RH / 2 - SLAB / 2, 0));
      }
      const b = new Batch();
      b.box(HW * 2 - 0.02, SLAB - 0.02, RD, "#e0b394", 0, -SLAB + 0.01, 0).box(0.46, RH, RD, "#e0b394", 0, 0, 0);
      // timber courses, as in the old houses of Al-Balad
      b.box(HW * 2 + 0.06, 0.1, 0.06, "#7a4528", 0, -SLAB + 0.04, FRONT + 0.31).box(HW * 2 + 0.06, 0.07, 0.05, "#7a4528", 0, 3.34, FRONT + 0.31);
      for (const s of [-1, 1]) {
        b.box(0.05, 0.1, RD + 0.6, "#7a4528", s * (HW + 0.01), -SLAB + 0.04, 0);
        // side windows with little hoods
        const t = trim[(f * 2 + (s > 0 ? 1 : 0)) % 4];
        for (const z of [-1.1, 0.9]) {
          b.box(0.34, 1.9, 1.15, t[0], s * (HW + 0.15), 0.75, z).box(0.5, 0.12, 1.4, t[1], s * (HW + 0.17), 2.65, z).box(0.42, 0.14, 1.28, t[1], s * (HW + 0.15), 0.63, z);
          for (let k = 0; k < 5; k++) b.box(0.03, 1.5, 0.05, t[2], s * (HW + 0.33), 0.95, z - 0.42 + k * 0.21);
          for (let k = 0; k < 6; k++) b.box(0.03, 0.05, 0.95, t[2], s * (HW + 0.33), 1.0 + k * 0.27, z);
        }
      }
      [-1, 1].forEach((s) => {
        const i = [...Array(10).keys()].find((k) => 4 - Math.floor(k / 2) === f && SIDE[k] === s)!;
        const wood = this.woods[(i * 3 + f) % 4], t = trim[(i * 3 + f) % 4];
        const x = s * CX, z = FRONT + 0.3;
        // crown: stepped cornice with a scalloped fringe
        b.box(6.02, 0.12, 0.72, t[1], x, 3.2, z + 0.24).box(6.2, 0.09, 0.86, t[0], x, 3.32, z + 0.26).box(5.9, 0.08, 0.66, t[2], x, 3.41, z + 0.2);
        for (let k = 0; k < 17; k++) b.geo(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 14, 1, false, 0, Math.PI), t[k % 2 ? 0 : 2], [x - 2.8 + k * 0.35, 3.2, z + 0.61], [F, F, 0]);
        // sill with corbels
        b.box(5.9, 0.12, 0.66, t[1], x, -0.1, z + 0.2).box(5.7, 0.12, 0.5, t[0], x, -0.22, z + 0.14);
        for (let k = 0; k < 6; k++) b.box(0.16, 0.18, 0.36, t[2], x - 2.5 + k * 1.0, -0.38, z + 0.12).box(0.12, 0.12, 0.2, t[1], x - 2.5 + k * 1.0, -0.48, z + 0.06);
        // posts and cheeks
        for (const q of [-1, 1]) b.box(0.13, 3.2, 0.5, t[1], x + q * 2.815, 0.01, z + 0.16).cyl(0.07, 0.07, 3.2, t[2], x + q * 2.83, 0, z + 0.43);
        // folding leaves: two pairs
        const leafG = new THREE.BoxGeometry(1.37, 3.16, 0.06).translate(0.685, 1.6, 0);
        const leaves = [-1, 1].map((q) => {
          const a = new THREE.Group(), c = new THREE.Group();
          const lg = leafG.clone();
          if (q > 0) lg.scale(-1, 1, 1).rotateY(0);
          if (q > 0) { const ix = lg.index!; for (let n = 0; n < ix.count; n += 3) { const v = ix.getX(n); ix.setX(n, ix.getX(n + 1)); ix.setX(n + 1, v); } lg.computeVertexNormals(); }
          a.add(mesh(lg, wood));
          c.add(mesh(lg, wood));
          a.position.set(x + q * 2.75, 0.02, z + 0.3);
          c.position.set(-q * 1.375, 0, 0);
          a.add(c);
          g.add(a);
          return [a, c] as [THREE.Group, THREE.Group];
        });
        const room = ROOMS[i]();
        soakRoom(room.group);
        room.group.position.set(x, 0, 0);
        room.group.visible = false;
        const baby = makeHatchling();
        baby.g.position.set(room.nook[0], room.nook[1] + 0.42, room.nook[2]);
        baby.hit.userData.room = i;
        room.group.add(baby.g);
        this.babies[i] = baby;
        g.add(room.group);
        this.rooms[i] = { ...room, x, y: roomY(i), open: 0, leaves };
        // coral takes hold on the cornice and the sill, thicker the deeper you go
        const lush = 1 + (4 - f) * 0.12;
        garden(b, x + s * 2.55, 3.46, z + 0.2, 0.5 * lush, i * 7 + 3, 3, 0.5);
        if (f < 4) garden(b, x - s * 2.3, 3.46, z + 0.2, 0.4 * lush, i * 7 + 5, 2, 0.4);
      });
      for (const s of [-1, 1]) {
        garden(b, s * (HW + 0.02), -0.3, FRONT + 0.4, 0.62 + (4 - f) * 0.07, f * 13 + s + 20, 4, 0.35);
        if (f < 4) garden(b, s * (HW + 0.1), 0.72, -0.2, 0.6, f * 17 + s + 50, 3, 0.8);
      }
      if (f < 4) garden(b, 0, -0.3, FRONT + 0.42, 0.42 + (4 - f) * 0.05, f * 5 + 71, 3, 0.3);
      b.build(g, solidOut);
      this.floors.push(g);
      scene.add(g);
    }

    this.buildGround(wall);
    this.buildRoof(wall);
    this.buildAround();
    const probe = this.rooms;
    probe.forEach((r) => this.setOpen(r, 0));
  }

  private buildGround(wall: THREE.Material) {
    const g = new THREE.Group(), b = new Batch();
    const sh = new THREE.Shape();
    sh.moveTo(-HW, 0).lineTo(HW, 0).lineTo(HW, GROUND).lineTo(-HW, GROUND).closePath();
    const arch = (x: number, w: number, h: number) => {
      const p = new THREE.Path();
      p.moveTo(x - w / 2, 0.01).lineTo(x - w / 2, h - w * 0.45);
      p.quadraticCurveTo(x - w / 2, h - w * 0.12, x, h);
      p.quadraticCurveTo(x + w / 2, h - w * 0.12, x + w / 2, h - w * 0.45);
      p.lineTo(x + w / 2, 0.01).closePath();
      return p;
    };
    sh.holes.push(arch(0, 2.5, 3.9), arch(-4.3, 3.3, 3.5), arch(4.3, 3.3, 3.5));
    g.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false }).translate(0, 0, FRONT - 0.1), wall));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.58, GROUND, RD), wall, s * (HW - 0.29), GROUND / 2, 0));
    b.box(HW * 2, 0.3, RD, "#e0b394", 0, GROUND - 0.28, 0).box(HW * 2 + 0.3, 0.18, 0.5, "#7a4528", 0, GROUND + 0.02, FRONT + 0.25);
    // front door: two carved leaves
    for (const s of [-1, 1]) {
      b.box(1.2, 3.8, 0.12, "#0f6f68", s * 0.62, 0, FRONT - 0.2);
      for (let r = 0; r < 4; r++) b.box(0.86, 0.62, 0.06, "#13877d", s * 0.62, 0.3 + r * 0.82, FRONT - 0.12).box(0.44, 0.3, 0.06, "#4cc3b0", s * 0.62, 0.46 + r * 0.82, FRONT - 0.08, [0, 0, 0]);
      b.torus(0.09, 0.02, "#ffc65c", s * 0.16, 1.7, FRONT - 0.08);
    }
    b.box(2.9, 0.16, 0.9, "#f0cdb0", 0, 0, FRONT + 0.7).box(3.6, 0.09, 1.5, "#e0b394", 0, 0, FRONT + 0.8);
    // two little shops under the arches
    const front = (seed: number, a: string, c2: string) =>
      new THREE.MeshBasicMaterial({
        map: canvasTex(330, 350, (c) => {
          const r = rng(seed), gr = c.createLinearGradient(0, 0, 0, 350);
          gr.addColorStop(0, "#ffce6a"); gr.addColorStop(1, a); c.fillStyle = gr; c.fillRect(0, 0, 330, 350);
          const cs = ["#13877d", "#e2543a", "#ffe9b0", "#2a6fae", c2, "#7a2f52"];
          for (let y = 0; y < 4; y++) { c.fillStyle = "#6d3216"; c.fillRect(20, 126 + y * 56, 290, 7); let x = 26; while (x < 296) { const w = 10 + r() * 16, h = 18 + r() * 24; c.fillStyle = cs[(r() * 6) | 0]; c.beginPath(); c.roundRect(x, 126 + y * 56 - h, w, h, 4); c.fill(); x += w + 4; } }
          c.fillStyle = "#fff6d8"; for (const x of [90, 165, 240]) { c.beginPath(); c.arc(x, 56, 11, 0, 7); c.fill(); }
        }),
      });
    const s1 = front(5, "#d8663a", "#4a8a3c"), s2 = front(9, "#b8485a", "#f0a63a");
    this.shops = [s1, s2];
    g.add(mesh(new THREE.PlaneGeometry(3.3, 3.5), s1, -4.3, 1.75, FRONT - 0.6, false), mesh(new THREE.PlaneGeometry(3.3, 3.5), s2, 4.3, 1.75, FRONT - 0.6, false));
    for (const [x, c1] of [[-4.3, "#e2543a"], [4.3, "#2a6fae"]] as const) {
      for (let i = 0; i < 9; i++) b.box(0.42, 0.05, 1.5, i % 2 ? "#fff1dc" : c1, x - 1.68 + i * 0.42, 3.0, FRONT + 0.95, [0.38, 0, 0]);
      // crates of fruit
      for (let i = 0; i < 3; i++) {
        const cx = x - 1 + i * 0.95;
        b.box(0.8, 0.42, 0.6, "#a4572a", cx, 0, FRONT + 0.8);
        for (let k = 0; k < 11; k++) b.ball(0.1, ["#ff8a2a", "#d8223a", "#ffd034"][i], cx - 0.28 + (k % 4) * 0.19, 0.46 + (k > 7 ? 0.09 : 0), FRONT + 0.62 + Math.floor((k % 8) / 4) * 0.2 + (k > 7 ? 0.1 : 0), 8);
      }
    }
    // name plate over the door
    const plate = canvasTex(512, 128, (c) => { c.fillStyle = "#17457a"; c.beginPath(); c.roundRect(0, 0, 512, 128, 18); c.fill(); c.strokeStyle = "#ffe9b0"; c.lineWidth = 6; c.beginPath(); c.roundRect(12, 12, 488, 104, 12); c.stroke(); c.fillStyle = "#fff6e2"; c.font = "76px Rakkas, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("عبدالعزيز", 256, 62); });
    g.add(mesh(new THREE.BoxGeometry(1.7, 0.42, 0.05), new THREE.MeshBasicMaterial({ map: plate }), 0, 4.24, FRONT + 0.38, false));
    // door lanterns
    this.lanterns = glow("#ffc46a", 0.9);
    for (const [x, k] of [[-6.6, 1], [6.6, 2], [-1.95, 3], [2.0, 4]]) garden(b, x, 0, FRONT + 1.5, 0.85, k * 19, 4, 0.7);
    for (const s of [-1, 1]) {
      b.box(0.06, 0.06, 0.5, "#4a1f10", s * 1.75, 3.35, FRONT + 0.55).cyl(0.03, 0.14, 0.14, "#4a1f10", s * 1.75, 3.14, FRONT + 0.75, undefined, 6).cyl(0.14, 0.08, 0.06, "#4a1f10", s * 1.75, 2.74, FRONT + 0.75, undefined, 6);
      g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 6), this.lanterns, s * 1.75, 2.97, FRONT + 0.75, false));
    }
    // bench and pots
    b.soft(1.0, 0.1, 0.42, "#a4572a", -2.1, 0.42, FRONT + 0.75, 0.03).box(0.08, 0.42, 0.36, "#4a1f10", -2.5, 0, FRONT + 0.75).box(0.08, 0.42, 0.36, "#4a1f10", -1.75, 0, FRONT + 0.75);
    for (const x of [2.1, 6.9, -6.9]) { b.cyl(0.3, 0.2, 0.5, "#2a6fae", x, 0, FRONT + 0.9); for (let i = 0; i < 12; i++) b.ball(0.16, i % 4 ? "#2f8a56" : "#ff5d8f", x + Math.cos(i * 2.4) * 0.22, 0.6 + (i % 4) * 0.14, FRONT + 0.9 + Math.sin(i * 2.4) * 0.22, 8); }
    b.build(g, solidOut);
    this.scene.add(g);
  }
  private shops: THREE.MeshBasicMaterial[] = [];
  private lanterns!: THREE.MeshBasicMaterial;

  private buildRoof(wall: THREE.Material) {
    const g = this.roof, b = new Batch();
    b.box(HW * 2 + 0.3, 0.3, RD + 0.9, "#e9c6a6", 0, 0, 0.1).box(HW * 2 + 0.5, 0.12, RD + 1.1, "#7a4528", 0, 0.28, 0.1);
    const par = new Batch();
    // pierced parapet with stepped merlons
    for (let i = 0; i < 17; i++) {
      const x = -HW + 0.4 + i * ((HW * 2 - 0.8) / 16);
      par.box(0.62, 0.62, 0.22, "#f7dcc0", x, 0.4, FRONT + 0.3).box(0.4, 0.22, 0.22, "#f7dcc0", x, 1.02, FRONT + 0.3).box(0.18, 0.18, 0.22, "#f7dcc0", x, 1.24, FRONT + 0.3);
    }
    b.box(HW * 2, 0.34, 0.2, "#f3d2b4", 0, 0.4, FRONT + 0.29);
    for (const s of [-1, 1]) b.box(0.22, 0.75, RD, "#f3d2b4", s * (HW - 0.12), 0.4, 0);
    par.build(g, solidOut);
    // roof kiosk
    g.add(mesh(new THREE.BoxGeometry(3.6, 2.5, 2.6), wall, 3.9, 1.65, -0.8));
    b.box(4.1, 0.16, 3.1, "#13877d", 3.9, 2.9, -0.8).box(3.8, 0.12, 2.8, "#4cc3b0", 3.9, 3.06, -0.8).box(1.5, 1.7, 0.1, "#a4572a", 3.3, 0.4, 0.55).box(1.0, 1.0, 0.1, "#2a6fae", 4.8, 1.1, 0.55);
    for (let i = 0; i < 5; i++) b.box(0.04, 1.0, 0.04, "#74b4e4", 4.4 + i * 0.2, 1.1, 0.62);
    // water tank, dish
    b.cyl(0.8, 0.8, 1.5, "#ffffff", -5.1, 0.95, -1.0, undefined, 28).cyl(0.3, 0.8, 0.25, "#e6eef0", -5.1, 2.45, -1.0, undefined, 28).box(1.5, 0.5, 1.5, "#7a4528", -5.1, 0.4, -1.0);
    b.geo(new THREE.SphereGeometry(0.75, 20, 8, 0, Math.PI * 2, 0, 0.9), "#fff6ea", [5.2, 3.7, -0.7], [2.2, 0.4, 0]).cyl(0.04, 0.04, 0.8, "#4a1f10", 5.2, 3.1, -0.9);
    // rug, cushions, tea
    b.box(3.2, 0.04, 1.9, "#d8223a", -1.6, 0.4, 0.5).box(2.8, 0.05, 1.5, "#ffc23c", -1.6, 0.4, 0.5).box(2.5, 0.06, 1.2, "#d8223a", -1.6, 0.4, 0.5);
    for (let i = 0; i < 4; i++) b.soft(0.72, 0.5, 0.3, ["#13877d", "#ffc23c", "#e2543a", "#2a6fae"][i], -2.8 + i * 0.8, 0.45, -0.3, 0.12, [-0.2, 0, 0]);
    b.cyl(0.4, 0.4, 0.05, "#ffc65c", -1.5, 0.62, 0.7).cyl(0.06, 0.1, 0.24, "#e2543a", -1.5, 0.67, 0.7);
    // spare tanks along the wall, a lifebuoy on the kiosk
    for (let i = 0; i < 6; i++) b.geo(new THREE.CapsuleGeometry(0.17, 0.75, 5, 14), i % 3 ? "#ffd23e" : "#ff6a3c", [0.2 + i * 0.42, 1.0, 0.2]).cyl(0.05, 0.05, 0.14, "#dfe7ea", 0.2 + i * 0.42, 1.5, 0.2);
    b.torus(0.42, 0.13, "#ff6a3c", 5.35, 2.1, 0.66);
    // drying line
    b.cyl(0.05, 0.05, 2.7, "#7a4528", -4.0, 0.4, -1.8).cyl(0.05, 0.05, 2.7, "#7a4528", 1.4, 0.4, -1.8).tube([[-4, 3, -1.8], [-1.3, 2.75, -1.8], [1.4, 3, -1.8]], 0.015, "#fff");
    const suit = new THREE.Shape();
    [[-0.12, 0], [-0.5, -0.5], [-0.38, -0.6], [-0.21, -0.36], [-0.21, -0.78], [-0.25, -1.45], [-0.06, -1.45], [0, -0.86], [0.06, -1.45], [0.25, -1.45], [0.21, -0.78], [0.21, -0.36], [0.38, -0.6], [0.5, -0.5], [0.12, 0]].forEach(([x, y], k) => (k ? suit.lineTo(x, y) : suit.moveTo(x, y)));
    ["#ff6a3c", "#1c2d3f", "#ffffff", "#0f8f86", "#ffc23c"].forEach((c, i) => {
      const w = 0.72 + (i % 2) * 0.24, m = mesh(i === 1 || i === 3 ? new THREE.ShapeGeometry(suit) : new THREE.PlaneGeometry(w, 1.0, 1, 1).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.95 }), -3.2 + i * 0.98, 2.84 - (i > 0 && i < 4 ? 0.07 : 0), -1.8);
      g.add(m);
      this.cloths.push(m);
    });
    for (const [x, z] of [[1.4, 1.6], [6.1, 1.7], [-6.0, 1.5]]) { b.cyl(0.26, 0.2, 0.42, "#e2543a", x, 0.4, z); for (let i = 0; i < 9; i++) b.ball(0.17, i % 3 ? "#3f9a5c" : "#2f7a4a", x + Math.cos(i * 2.2) * 0.18, 0.95 + (i % 3) * 0.18, z + Math.sin(i * 2.2) * 0.18, 8); }
    b.build(g, solidOut);
    this.scene.add(g);
  }

  private buildAround() {
    const { scene } = this, b = new Batch();
    // the sea floor
    const sand = canvasTex(512, 512, (c) => {
      const gr = c.createRadialGradient(256, 256, 90, 256, 256, 256);
      gr.addColorStop(0, "rgba(246,214,160,1)"); gr.addColorStop(0.55, "rgba(236,200,146,1)"); gr.addColorStop(1, "rgba(236,200,146,0)");
      c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
    });
    const dune = new THREE.PlaneGeometry(100, 64, 90, 56).rotateX(-F), dp = dune.attributes.position;
    for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), z = dp.getZ(i); dp.setY(i, Math.sin(x * 0.3 + Math.sin(z * 0.24) * 2) * 0.16 * clamp((Math.abs(x) - 5) / 6) + Math.sin(z * 2.2 + Math.sin(x * 0.5) * 1.6) * 0.045 - 0.06); }
    dune.computeVertexNormals();
    const floor = mesh(dune, soak(new THREE.MeshStandardMaterial({ map: sand, transparent: true, roughness: 1 }), { light: 1.1 }), 0, 0, 2, false);
    floor.receiveShadow = true;
    scene.add(floor);
    const r = rng(41);
    for (let i = 0; i < 26; i++) b.soft(0.9 + r() * 0.8, 0.07, 0.6 + r() * 0.4, ["#f0cdb0", "#dca682", "#f7dcc0"][i % 3], -5 + r() * 10, -0.02, 4.2 + r() * 6, 0.02, [0, r() * 0.3, 0]);
    // coral towers close by
    pinnacle(b, -12.6, 0.5, 5.4, 1.9, "#e0a088", 3, true);
    pinnacle(b, 12.8, -0.5, 6.4, 2.1, "#d9929c", 8, true);
    pinnacle(b, -17.5, -3, 8.2, 2.6, "#cf93ab", 12, true);
    pinnacle(b, 18, -3.5, 7, 2.5, "#e0a088", 19, true);
    for (let i = 0; i < 9; i++) garden(b, (i % 2 ? 1 : -1) * (8.6 + r() * 7), 0, 2 + r() * 4.5, 0.8 + r() * 0.5, 100 + i, 3, 0.8);
    // starfish
    for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 24, z = 5.5 + r() * 4, a0 = r() * 6; for (let k = 0; k < 5; k++) { const a = a0 + (k / 5) * 6.283; b.geo(new THREE.CapsuleGeometry(0.06, 0.24, 3, 6).rotateZ(F), i % 2 ? "#ff6a3c" : "#ffd23e", [x + Math.cos(a) * 0.15, 0.1, z + Math.sin(a) * 0.15], [0, -a, 0]); } }
    b.build(scene, solidOut);
    // reef further out, two flat layers in the haze
    for (const [mat, z, n, seed, h] of [[this.reef, -20, 9, 5, 7], [this.reefFar, -38, 11, 23, 11]] as const) {
      const q = rng(seed), rb = new Batch();
      for (let i = 0; i < n; i++) pinnacle(rb, (i / (n - 1) - 0.5) * (z === -20 ? 92 : 150) + (q() - 0.5) * 6, z, h * (0.45 + q() * 0.8), 2.4 + q() * 2.6, "#fff", seed * 10 + i);
      rb.build(scene, mat);
    }
    scene.add(makeGrass(), this.rays.g, this.bubbles.g, this.schools.group, this.jellies.g);

    // the waterline
    this.line.add(this.surface.mesh, this.boat.g, this.shore.g);
    scene.add(this.line);
    [["y", 16.9, 14.5, 0.4, 0.085, 2.6], ["y", 8.8, 15.5, 2.9, -0.07, 3.2]].forEach((k) => { const t = makeTurtle(); t.g.scale.setScalar(k[5] as number); scene.add(t.g); this.others.push({ t, y: k[1] as number, r: k[2] as number, o: k[3] as number, v: k[4] as number }); });
    scene.add(this.guide.g, this.diver.g);
    // clouds
    const q = rng(15);
    for (const [x, y, z, s] of [[17, 33, -18, 1.4], [-34, 37, -22, 1.2]]) {
      const g = new THREE.Group();
      for (let i = 0; i < 8; i++) { const e = mesh(new THREE.SphereGeometry(1, 18, 12), this.cloudMat, (i - 3.5) * 0.95, (q() - 0.3) * 0.6, q() * 0.8, false); const k = 0.7 + Math.sin(((i + 0.5) / 8) * Math.PI) * 1.0; e.scale.set(k * 1.2, k * 0.72, k); g.add(e); }
      g.position.set(x, y, z);
      g.userData = { x, s };
      this.clouds.push(g);
      scene.add(g);
    }
    // gulls
    const wing = new THREE.PlaneGeometry(0.5, 0.26).rotateX(-F).translate(0.25, 0, 0), body = new THREE.SphereGeometry(0.12, 8, 6).scale(0.8, 0.8, 2);
    const wm = new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, emissive: "#fff", emissiveIntensity: 0.15 });
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group(), l = mesh(wing, wm, 0, 0, 0, false), rr = mesh(wing, wm, 0, 0, 0, false);
      rr.scale.x = -1;
      g.add(mesh(body, wm, 0, 0, 0, false), l, rr);
      this.birds.push({ g, l, r: rr, o: i * 0.31 + q() * 0.2 });
      scene.add(g);
    }
  }

  private setOpen(r: House["rooms"][number], o: number) {
    r.open = o;
    r.group.visible = o > 0.004;
    const a = smooth(o) * 1.62;
    r.leaves.forEach(([x, y], i) => { const q = i ? 1 : -1; x.rotation.y = q * a; y.rotation.y = -q * a * 1.94; });
  }

  /* ------------------------------------------------------ camera */
  private pose(i: number) {
    const a = this.w / this.h, tall = a < 0.95;
    if (i === 0) return tall ? { x: 0, y: 20.4, z: 0, H: 15.5 / a, yaw: 0.34, pitch: 0.0, ox: 0, oy: -0.19 } : { x: 0, y: 19.6, z: 0, H: Math.max(20, 32 / a), yaw: 0.46, pitch: 0.0, ox: 0.215, oy: 0.03 };
    if (i <= 10) {
      const k = i - 1, s = SIDE[k];
      return tall
        ? { x: s * CX, y: roomY(k) + 1.6, z: FRONT, H: 6.1 / a, yaw: s * -0.07, pitch: 0.05, ox: 0, oy: -0.2 }
        : { x: s * CX, y: roomY(k) + 1.62, z: FRONT, H: Math.max(5.9, 10.5 / a), yaw: s * -0.13, pitch: 0.075, ox: -s * 0.195, oy: 0.01 };
    }
    return tall ? { x: 0, y: 14, z: 0, H: Math.max(54, 17 / a), yaw: -0.24, pitch: 0.03, ox: 0, oy: -0.19 } : { x: 0, y: 13.2, z: 0, H: Math.max(30, 40 / a), yaw: -0.36, pitch: 0.02, ox: 0.2, oy: 0.03 };
  }

  private aim(s: number) {
    const i = clamp(Math.floor(s), 0, 11), u = s - i;
    const A = this.pose(i), B = this.pose(Math.min(12, i + 1));
    let e = clamp((u - 0.2) / 0.6);
    e = this.still ? (u < 0.5 ? 0 : 1) : e * e * e * (e * (e * 6 - 15) + 10);
    const m = (k: keyof typeof A) => lerp(A[k], B[k], e);
    const inside = i > 0 && i < 10 ? Math.sin(e * Math.PI) : 0;
    const H = m("H") * (1 + inside * 0.28) * (1 - this.dolly * 0.42);
    const d = H / (2 * Math.tan((14 * Math.PI) / 180));
    const yaw = m("yaw") + this.mx * 0.055, pitch = m("pitch") - this.my * 0.035;
    const tx = m("x"), ty = m("y"), tz = m("z");
    this.cam.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * d, Math.max(0.6, ty + Math.sin(pitch) * d), tz + Math.cos(yaw) * Math.cos(pitch) * d);
    this.cam.lookAt(tx, ty, tz);
    this.view = { yaw, H, d, e, i };
    this.cam.setViewOffset(this.w, this.h, -m("ox") * this.w * (1 - this.dolly), -m("oy") * this.h * (1 - this.dolly * 0.6), this.w, this.h);
  }

  private view = { yaw: 0, H: 6, d: 12, e: 0, i: 0 };
  private v1 = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private v3 = new THREE.Vector3();
  private look = new THREE.Matrix4();
  private qt = new THREE.Quaternion();

  /** Turn the waterline to face the camera and set down what floats on it. */
  private float(s: number, t: number, night: number) {
    const { yaw } = this.view, c = this.cam.position, near = lerp(8.5, 3.3, smooth(s)) + smooth((s - 11) / 1) * 5.2;
    this.line.rotation.y = yaw;
    const cz = c.x * Math.sin(yaw) + c.z * Math.cos(yaw), cx = c.x * Math.cos(yaw) - c.z * Math.sin(yaw);
    // how high something at depth z must sit to look level with the front edge
    const at = (z: number) => c.y + ((LEVEL - c.y) * (cz - z)) / Math.max(1, cz - near);
    this.surface.mesh.position.set(0, LEVEL, near);
    const show = s < 1.6 || s > 10.6;
    this.boat.g.visible = this.shore.g.visible = show;
    this.surface.mesh.visible = s < 2.4 || s > 10.6;
    const tall = this.w / this.h < 0.95;
    const bz = near - 2.4;
    this.boat.g.position.set((tall ? -5.6 : -11.6) - smooth((1.6 - Math.abs(s - 1)) * 0.7) * (s < 6 ? smooth(s) * 13 : 0) + Math.sin(t * 0.2) * 0.4, at(bz) - 0.3 + Math.sin(t * 1.1) * 0.09, bz);
    this.boat.g.rotation.set(Math.sin(t * 0.9) * 0.04, -0.35, Math.sin(t * 1.1 + 0.6) * 0.035);
    this.boat.g.scale.setScalar(tall ? 0.8 : 1);
    this.boat.lamp.color.set("#ffcf7a").multiplyScalar(0.8 + night);
    this.shore.g.position.set(cx * 0.4, at(-34) - 0.25, -34);
    this.shore.g.scale.setScalar(1.25);
    this.shore.jet.scale.y = 1 + Math.sin(t * 2.3) * 0.025;
    // where the front edge falls on the screen, for the page behind the canvas
    this.v1.set(cx, LEVEL, near).applyAxisAngle(this.v2.set(0, 1, 0), yaw).project(this.cam);
    return ((1 - this.v1.y) / 2) * this.h;
  }

  /** Fish and jellyfish swim around the words, never behind them. */
  private part = (v: THREE.Vector3, pad: number) => {
    const { i, e } = this.view, stop = e < 0.5 ? i : i + 1, hold = smooth(Math.abs(e - 0.5) * 2.4);
    if (this.w / this.h < 0.95 || hold < 0.01) return;
    const room = stop > 0 && stop < 11, cx = room ? (SIDE[stop - 1] < 0 ? 0.18 : 0.82) : 0.2, rx = (room ? 0.2 : 0.27) + pad, ry = (room ? 0.29 : 0.36) + pad;
    const p = this.v3.copy(v).project(this.cam), x = (p.x + 1) / 2, y = (1 - p.y) / 2;
    const qx = (x - cx) / rx, qy = (y - 0.51) / ry, r = Math.pow(qx ** 4 + qy ** 4, 0.25);
    if (r >= 1 || r < 0.001) return;
    const push = ((1 + 0.32 * (1 - r)) / r - 1) * hold;
    p.x += qx * push * rx * 2;
    p.y -= qy * push * ry * 2;
    v.copy(p.unproject(this.cam));
  };

  /** Screen spots where the guide turtle and the diver wait at each stop: x, y, size against the frame height. */
  private rest(i: number, who: 0 | 1): [number, number, number] {
    const a = this.w / this.h, tall = a < 0.95;
    if (tall) {
      if (i === 0) return who ? [0.12, 0.3, 0.09] : [0.34, 0.42, 0.44 * a];
      if (i > 10) return who ? [0.13, 0.3, 0.07] : [0.8, 0.33, 0.3 * a];
      return who ? [SIDE[i - 1] < 0 ? -0.3 : 1.3, 0.5, 0.1] : [SIDE[i - 1] < 0 ? 0.2 : 0.8, 0.455, 0.24 * a];
    }
    if (i === 0) return who ? [0.075, 0.86, 0.15] : [0.415, 0.8, 0.27];
    if (i > 10) return who ? [0.1, 0.87, 0.13] : [0.46, 0.76, 0.21];
    const left = SIDE[i - 1] < 0;
    return who ? [left ? 0.24 : 0.78, 0.885, 0.13] : [left ? 0.2 : 0.8, 0.17, 0.15];
  }

  /** Fly something along the path between two stops, in screen space, always in front of the house. */
  private lead(o: THREE.Object3D, m: { x: number; y: number; vx: number; vy: number; on: boolean }, who: 0 | 1, s: number, t: number, dt: number) {
    const i = clamp(Math.floor(s), 0, 11), A = this.rest(i, who), B = this.rest(Math.min(12, i + 1), who);
    let e = clamp((s - i - (who ? 0.24 : 0.16)) / 0.62);
    e = this.still ? Math.round(e) : e * e * (3 - 2 * e);
    const arc = Math.sin(e * Math.PI), same = Math.abs(A[0] - B[0]) < 0.2 ? 1 : 0;
    const x = lerp(A[0], B[0], e) + same * arc * (0.5 - A[0]) * 0.9 + Math.sin(t * 0.31 + who * 2) * 0.012;
    const y = lerp(A[1], B[1], e) + arc * (who ? -0.16 : 0.3) + (same ? Math.sin(e * Math.PI * 2) * 0.12 : 0) + Math.sin(t * 0.62 + who) * 0.012;
    const size = lerp(A[2], B[2], e) * this.view.H * (1 + arc * 0.22);
    if (!m.on) { m.x = x; m.y = y; m.on = true; }
    const k = 1 - Math.exp(-dt * 4.5), a = this.w / this.h;
    const ux = ((x - m.x) * a) / Math.max(dt, 0.008), uy = (m.y - y) / Math.max(dt, 0.008);
    m.x = x; m.y = y;
    m.vx += (clamp(ux, -2, 2) - m.vx) * k; m.vy += (clamp(uy, -2, 2) - m.vy) * k;
    // turn the screen spot into a place in the water
    const near = this.v1.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize();
    const fwd = this.v2.set(0, 0, -1).applyQuaternion(this.cam.quaternion), dist = this.view.d * (s < 0.5 || s > 11 ? 0.7 : 0.72);
    o.position.copy(this.cam.position).addScaledVector(near, dist / near.dot(fwd));
    o.position.y = Math.min(o.position.y, LEVEL - size * 0.2);
    // face where it is going; at rest, look towards the house
    const right = this.v1.set(1, 0, 0).applyQuaternion(this.cam.quaternion), back = fwd.negate(), rest = x < 0.5 ? 0.16 : -0.16;
    const dir = this.v3.copy(right).multiplyScalar(m.vx + rest).addScaledVector(back, who ? 0.02 : 0.05);
    dir.y += m.vy * 0.8 + (who ? 0 : 0.01);
    dir.normalize();
    const up = right.set(0, who ? 1 : 0.62, 0).addScaledVector(back, who ? 0.25 : 0.78).normalize();
    this.look.lookAt(dir, this.v2.set(0, 0, 0), up);
    this.qt.setFromRotationMatrix(this.look);
    if (this.still || o.userData.set === undefined) { o.quaternion.copy(this.qt); o.userData.set = 1; } else o.quaternion.slerp(this.qt, 1 - Math.exp(-dt * 5));
    o.scale.setScalar(size * (who ? 1 : 1.05));
    return { speed: Math.min(1, Math.hypot(m.vx, m.vy)), size };
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.cam.aspect = w / h;
    this.r.setPixelRatio(this.dpr);
    this.r.setSize(w, h, false);
  }
  pointer(x: number, y: number) { this.px = x; this.py = y; }
  /** Push the camera into the room while the project page opens. */
  enter(on: boolean) { this.dollyTo = on ? 1 : 0; }

  private ray = new THREE.Raycaster();
  pick(x: number, y: number): number {
    this.ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), this.cam);
    const open = this.babies.filter((_, i) => this.rooms[i].open > 0.5).map((c) => c.hit);
    const hit = this.ray.intersectObjects(open, false)[0];
    return hit ? hit.object.userData.room : -1;
  }
  click(x: number, y: number) {
    const i = this.pick(x, y);
    if (i >= 0) { this.babies[i].hop = 1; this.ev.onTurtle(i); }
  }

  /** Draw one frame. s is the scroll position measured in stops. */
  render(s: number, now: number) {
    if (this.born < 0) { this.born = now; this.last = now; }
    const dt = Math.min(0.1, now - this.last), t = this.still ? 4 : now;
    this.last = now;
    this.frame++;
    if (!this.still) this.adapt(dt);
    this.s = s;
    const ease = 1 - Math.exp(-dt * 5);
    this.mx += (this.still ? 0 : this.px - this.mx) * ease;
    this.my += (this.still ? 0 : this.py - this.my) * ease;
    this.dolly += (this.dollyTo - this.dolly) * (1 - Math.exp(-dt * 6));

    /* intro: floors land one after another, then the shutters ripple */
    const age = this.still ? 9 : now - this.born;
    let shadow = this.frame < 3;
    if (age < 4.4) {
      shadow = true;
      this.floors.forEach((g, f) => {
        const u = clamp((age - 0.15 - f * 0.2) / 0.75);
        g.position.y = GROUND + SLAB + f * PITCH + (1 - easeOutBack(u)) * 13;
        g.visible = u > 0;
      });
      const u = clamp((age - 1.25) / 0.8);
      this.roof.position.y = TOP + (1 - easeOutBack(u)) * 12;
      this.roof.visible = u > 0;
    } else {
      this.floors.forEach((g, f) => { g.position.y = GROUND + SLAB + f * PITCH; g.visible = true; });
      this.roof.position.y = TOP;
      this.roof.visible = true;
    }

    /* rooms */
    const fin = smooth((s - 11.05) / 0.7);
    const active: [number, number][] = [];
    this.rooms.forEach((r, i) => {
      const d = s - (i + 1);
      let o = smooth(1 - (Math.abs(d) - 0.3) / 0.42);
      if (this.still) o = Math.abs(d) < 0.5 ? 1 : 0;
      if (s < 0.9) { const q = age - 1.9 - (9 - i) * 0.09; o = Math.max(o, q > 0 && q < 1.5 ? Math.sin((q / 1.5) * Math.PI) * 0.55 : 0); }
      // the top windows stay ajar on the first screen
      if (i < 2) o = Math.max(o, clamp((age - 2.6 - i * 0.2) / 1) * 0.42 * (1 - smooth(s / 0.5)));
      o = Math.max(o, clamp(fin * 1.8 - i * 0.08));
      if (Math.abs(o - r.open) > 0.0005) { this.setOpen(r, o); shadow = true; }
      if (r.group.visible) {
        r.tick?.(t, o, clamp(d, -1, 1));
        active.push([i, fin > 0.2 ? 0 : o]);
      }
      const c = this.babies[i];
      if (r.group.visible) {
        if (c.hop > 0) c.hop = Math.max(0, c.hop - dt * 0.7);
        const a = t * 0.55 + i, h = c.hop, q = 0.2 + h * 0.35;
        c.turtle.swim(t * (1.5 + h * 2) + i, 0.4 + h);
        c.g.position.set(r.nook[0] + Math.cos(a) * q, r.nook[1] + 0.46 + Math.sin(t * 0.9 + i) * 0.07 + Math.sin(h * Math.PI) * 0.6, r.nook[2] + Math.sin(a) * q * 0.7);
        c.turtle.g.rotation.set(0.12 + h * Math.PI * 4, -a, 0.38);
      }
    });
    active.sort((a, b) => b[1] - a[1]);
    this.lamps.forEach((l, k) => {
      const a = active[k];
      l.intensity = a ? this.rooms[a[0]].light.power * a[1] : 0;
      if (!a) return;
      const r = this.rooms[a[0]];
      l.color.set(r.light.color);
      l.position.set(r.x + r.light.at[0], r.y + r.light.at[1], r.light.at[2]);
    });

    /* light and water */
    const deep = smooth((s - 2.6) / 4.6), night = smooth((s - 9.5) / 2), k = water(s);
    sea.time.value = t;
    sea.color.value.copy(k.c[1]);
    sea.sun.value = lerp(1.15, 0.5, deep);
    sea.self.value = lerp(0.1, 0.2, deep) + fin * 0.62;
    this.sun.color.copy(k.c[3]);
    this.sun.intensity = k.sun;
    this.fill.color.copy(k.c[4]);
    this.fill.groundColor.set("#e2b48a").lerp(this.dusk, deep);
    this.fill.intensity = k.fill;
    this.woods.forEach((w) => (w.emissiveIntensity = deep * 1.25));
    this.doorLight.intensity = deep * 46;
    this.lanterns.color.set("#ffc46a").multiplyScalar(0.8 + deep * 0.7);
    this.shops.forEach((m) => m.color.setScalar(lerp(0.72, 1.05, deep)));
    this.reef.color.copy(k.c[1]).lerp(k.c[2], 0.75);
    this.reefFar.color.copy(k.c[1]).lerp(k.c[2], 0.35);
    this.shore.far.color.set("#e8a06c").lerp(this.dusk, night);
    this.surface.u.uA.value.copy(k.c[0]);
    this.surface.u.uShine.value = lerp(1, 0.22, night);
    this.cloudMat.color.set("#ffffff").lerp(this.dusk, night);
    this.clouds.forEach((c, i) => { c.visible = s < 2; c.position.x = c.userData.x + Math.sin(t * 0.03 + i) * 3; c.scale.setScalar(c.userData.s); });

    /* roof life */
    const up = s < 1.8;
    this.birds.forEach((b, i) => {
      b.g.visible = up && age > 1.4;
      if (!b.g.visible) return;
      const a = t * 0.32 + b.o, R = 9.5 + Math.sin(i * 2.1) * 2;
      b.g.position.set(Math.cos(a) * R, TOP + 3.6 + Math.sin(a * 2 + i) * 1.2, Math.sin(a) * R * 0.7);
      b.g.rotation.y = -a;
      const f = Math.sin(t * 11 + i * 1.7) * 0.75;
      b.l.rotation.z = f; b.r.rotation.z = -f;
    });
    this.cloths.forEach((c, i) => { c.rotation.x = Math.sin(t * 1.5 + i * 0.8) * 0.2 + 0.06; });

    this.aim(s);
    const line = this.float(s, t, night), cy = this.cam.position.y, H = this.view.H, asp = this.w / this.h;
    const T = this.lead(this.guide.g, this.guideAt, 0, s, t, Math.max(dt, 0.001));
    this.stroke += dt * (0.8 + T.speed * 1.6);
    this.guide.swim(this.still ? 1 : this.stroke, T.speed);
    const D = this.lead(this.diver.g, this.diverAt, 1, s, t, Math.max(dt, 0.001));
    this.diver.swim(t, deep);
    this.mouth.set(0, 0, 0.36).applyMatrix4(this.diver.g.matrixWorld);
    this.others.forEach((o) => {
      const a = o.o + t * o.v, q = Math.sign(o.v);
      o.t.g.position.set(Math.cos(a) * o.r, o.y + Math.sin(a * 3) * 0.7, -7 + Math.sin(a) * 3.4);
      this.part(o.t.g.position, 0.08);
      o.t.g.rotation.set(0.25, -a + (q < 0 ? Math.PI : 0), q * 0.4);
      o.t.g.visible = Math.abs(o.y - cy) < H * 0.5 + 3;
      if (o.t.g.visible) o.t.swim(t + o.o, 0.3);
    });
    this.schools.tick(t, cy - H * 0.55, cy + H * 0.55, this.part);
    this.jellies.tick(t, smooth((s - 6) / 2), this.part);
    this.rays.tick(t, lerp(0.75, 0.14, deep) * (1 - night * 0.5));
    this.bubbles.tick(t, cy, H, asp, smooth((s - 5) / 3), this.still ? null : this.mouth, D.size);
    this.ev.onFrame({ top: "#" + k.c[0].getHexString(), mid: "#" + k.c[1].getHexString(), bottom: "#" + k.c[2].getHexString(), night, line, metres: clamp(LEVEL - cy, 0, 24) * smooth(s * 1.4), s });
    if (shadow || this.frame % 4 === 0) this.r.shadowMap.needsUpdate = true;
    this.r.render(this.scene, this.cam);
    if (this.frame === 1) this.ev.onReady();
  }

  /** Lower the resolution on slow machines, never the scene itself. */
  private adapt(dt: number) {
    this.slow = this.slow * 0.96 + (dt > 0.026 ? 1 : 0) * 0.04;
    if (this.frame > 120 && this.frame % 60 === 0 && this.slow > 0.55 && this.dpr > 0.8) {
      this.dpr = Math.max(0.8, this.dpr * 0.8);
      this.slow = 0;
      this.resize(this.w, this.h);
    }
  }
  get stats() { return { ...this.r.info.render, dpr: this.dpr, s: this.s }; }
  dispose() {
    this.r.dispose();
    this.canvas.replaceWith(this.canvas);
  }
}
