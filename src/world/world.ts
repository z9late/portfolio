import * as THREE from "three";
import { U, flats, height, rawHeight } from "./glsl";
import { DAY, dome, setSky } from "./sky";
import { Terrain } from "./terrain";
import { Lens } from "./post";
import { Wind } from "./wind";
import { SITES, STOPS, type Site } from "./stops";
import { BUILD, type Piece } from "./sites";

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const UP = new THREE.Vector3(0, 1, 0);
const RING = 150;

/** Runs the whole desert. `render(s)` takes the scroll position in stops: 0 is the first, 1.5 is halfway to the third. */
export class World {
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(40, 1, 0.15, 1600);
  private light = new THREE.DirectionalLight(0xffffff, 1);
  private terrain: Terrain;
  private lens: Lens;
  private wind: Wind;
  private sites = new Map<Site, { group: THREE.Group; piece: Piece | null; level: number }>();
  private w = 1; private h = 1; private ratio = 1; private slow = 0; private frames = 0;
  private then = 0; private at = 0; private speed = 0; private born = -1;
  private pointer = new THREE.Vector2(); private soft = new THREE.Vector2(); private live = false; private active = 0;
  private ray = new THREE.Raycaster();
  private hit = new THREE.Vector3(); private hitOk = false;
  private low: boolean;

  constructor(canvas: HTMLCanvasElement, private still: boolean, private giveUp: () => void = () => {}) {
    const q = new URLSearchParams(location.search).get("q");
    const small = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    this.low = q ? q === "low" : small;
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance", antialias: false });
    if (!gl.capabilities.isWebGL2 || !gl.extensions.has("EXT_color_buffer_float") && !gl.extensions.has("EXT_color_buffer_half_float")) throw new Error("No float targets");
    gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    gl.toneMapping = THREE.NoToneMapping;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    this.ratio = Math.min(devicePixelRatio, this.low ? 1.5 : 1.75);

    /* the sites stand in a ring, each looking outwards, so the last one leads back to the first */
    SITES.forEach((name, i) => {
      const a = (i / SITES.length) * Math.PI * 2, x = Math.sin(a) * RING, z = RING - Math.cos(a) * RING - RING;
      const r = name === "field" ? 46 : name === "candles" ? 24 : 17, level = rawHeight(x, z) * 0.6 + 1;
      flats.push({ x, z, r, level });
      const group = new THREE.Group();
      group.position.set(x, level, z); group.rotation.y = -a;
      this.scene.add(group);
      this.sites.set(name, { group, piece: null, level });
    });

    this.terrain = new Terrain(gl, this.low ? 1024 : 2048, this.low ? 14 : 28);
    this.lens = new Lens(gl, this.low ? 2 : 4);
    this.wind = new Wind(this.low ? 9000 : 26000);
    const L = this.light, S = L.shadow;
    L.castShadow = true; S.mapSize.set(this.low ? 1024 : 2048, this.low ? 1024 : 2048);
    S.bias = -0.0006; S.normalBias = 0.06; S.radius = 2.2;
    S.camera.near = 1; S.camera.far = 260;
    this.scene.add(L, L.target, this.terrain.mesh, dome(), this.wind.mesh);
  }

  /** Build the first view and let the graphics card prepare it before anything is shown. */
  async warm(stop: number) {
    const i = Math.max(0, Math.min(STOPS.length - 1, Math.round(stop)));
    this.site(STOPS[i].site);
    for (const [name, x] of this.sites) x.group.visible = name === STOPS[i].site;
    await this.gl.compileAsync(this.scene, this.cam);
  }
  private next(name: Site) {
    const x = this.sites.get(name)!;
    if (x.piece) return;
    this.site(name); x.group.visible = true;
    this.gl.compileAsync(x.group, this.cam, this.scene).catch(() => {});
    x.group.visible = false;
  }
  private site(name: Site) {
    const s = this.sites.get(name)!;
    if (!s.piece) {
     
      s.group.updateMatrixWorld(true);
      const ground = (x: number, z: number) => { const p = s.group.localToWorld(new THREE.Vector3(x, 0, z)); return height(p.x, p.z) - s.level; };
      s.piece = BUILD[name]({ group: s.group, ground, low: this.low, still: this.still, gl: this.gl });
      s.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.userData.shadow !== false) { o.castShadow = true; o.receiveShadow = true; } });
    }
    return s;
  }

  resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.fit();
  }
  private fit() {
    this.gl.setPixelRatio(this.ratio);
    this.gl.setSize(this.w, this.h, false);
    const d = this.gl.getDrawingBufferSize(new THREE.Vector2());
    this.lens.size(d.x, d.y);
    this.cam.aspect = this.w / this.h;
  }
  /** 1 while a project page is open: the camera leaves the words behind and walks up to the work. */
  focus = 0; private near = 0; private idle = 0; private stuck = 0;
  /** Pointer in -1..1, y up. `touch` rakes only while a finger is down. */
  point(x: number, y: number, on = true) { this.pointer.set(x, y); this.live = on; }

  /** Eye, target, lens and sun for one stop, `p` stops away from its middle. */
  private pose(i: number, p: number, eye: THREE.Vector3, at: THREE.Vector3, sun: THREE.Vector3) {
    const s = STOPS[i], g = this.sites.get(s.site)!.group, tall = this.w / this.h < 0.95;
    const k = Math.max(-0.6, Math.min(0.6, p));
    eye.set(...s.eye); at.set(...s.at);
    eye.sub(at).multiplyScalar(tall ? s.back ?? 1.3 : Math.max(1, 1.25 / Math.min(1.25, this.w / this.h) * 0.94)).add(at);
    if (tall) { at.y -= s.low ?? 0; eye.y -= Math.min(1, (s.low ?? 0) * 0.6); }
    eye.x += s.drift[0] * k; eye.y += s.drift[1] * k; eye.z += s.drift[2] * k;
    g.localToWorld(eye); g.localToWorld(at);
    const a = THREE.MathUtils.degToRad(s.sun[0]), e = THREE.MathUtils.degToRad(s.sun[1]);
    sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).applyAxisAngle(UP, g.rotation.y);
    return s.fov;
  }

  private e0 = new THREE.Vector3(); private e1 = new THREE.Vector3(); private a0 = new THREE.Vector3(); private a1 = new THREE.Vector3();
  private s0 = new THREE.Vector3(); private s1 = new THREE.Vector3(); private q0 = new THREE.Quaternion(); private q1 = new THREE.Quaternion(); private m = new THREE.Matrix4();

  render(s: number, t: number) {
    // very slow frames: first drop the resolution at once, and if that is not enough hand over to the still pictures
    this.stuck = t - this.then > 0.2 ? this.stuck + 1 : 0;
    if (this.stuck === 4) { this.ratio = Math.min(this.ratio, 0.6); this.fit(); }
    if (this.stuck > 14) { this.stuck = -1e9; this.giveUp(); return; }
    const dt = Math.min(0.1, Math.max(0.001, t - this.then)); this.then = t;
    if (this.born < 0) this.born = t;
    const age = this.still ? 99 : t - this.born;
    this.speed += (Math.abs(s - this.at) / dt - this.speed) * Math.min(1, dt * 5); this.at = s;
    U.uTime.value = this.still ? 20 : t;
    this.soft.lerp(this.pointer, 1 - Math.exp(-dt * 4));

    const i = Math.min(STOPS.length - 2, Math.max(0, Math.floor(s))), f = Math.min(1, Math.max(0, s - i)), A = STOPS[i], B = STOPS[i + 1], same = A.site === B.site;
    const k = ease((f - 0.16) / 0.68), c = this.cam, tall = this.w / this.h < 0.95;
    this.near += (this.focus - this.near) * (this.still ? 1 : 1 - Math.exp(-dt * 2.6));
    const f0 = this.pose(i, f, this.e0, this.a0, this.s0), f1 = this.pose(i + 1, f - 1, this.e1, this.a1, this.s1);
    this.q0.setFromRotationMatrix(this.m.lookAt(this.e0, this.a0, UP)); this.q1.setFromRotationMatrix(this.m.lookAt(this.e1, this.a1, UP));
    c.position.lerpVectors(this.e0, this.e1, k);
    c.quaternion.slerpQuaternions(this.q0, this.q1, k);
    if (!same) c.position.y += Math.sin(Math.PI * k) * 9;
    c.position.lerp(this.e0.lerp(this.e1, k).copy(k < 0.5 ? this.a0 : this.a1), this.near * 0.1);
    // the hand that holds the camera, and a slow push in on arrival
    if (!this.still) {
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), far = 0.8;
      c.position.addScaledVector(right, this.soft.x * far + Math.sin(t * 0.21) * 0.12); c.position.y += this.soft.y * far * 0.5 + Math.sin(t * 0.17) * 0.07;
      c.rotateY(-this.soft.x * 0.012); c.rotateX(this.soft.y * 0.006);
      const intro = 1 - ease(age / 5);
      if (s < 1) c.position.addScaledVector(right, -intro * 14).addScaledVector(UP, intro * 9);
    }
    c.position.y = Math.max(c.position.y, height(c.position.x, c.position.z) + 1.3);
    c.fov = f0 + (f1 - f0) * k;
    // leave room for the words: to the left on wide screens, below on tall ones
    const words = (1 - Math.sin(Math.PI * k) * 0.3) * (1 - this.near);
    if (tall) c.setViewOffset(this.w, this.h, 0, this.h * 0.2 * words, this.w, this.h);
    else c.setViewOffset(this.w, this.h, -this.w * 0.17 * words * (i + k < 0.5 ? 0.7 : 1), 0, this.w, this.h);
    c.updateProjectionMatrix(); c.updateMatrixWorld();

    /* light */
    const sun = this.s0.lerp(this.s1, k).normalize();
    if (sun.y < 0.05) { sun.y = 0.05; sun.normalize(); }
    if (i === 0 && age < 6) { sun.y *= 0.35 + 0.65 * ease(age / 6); sun.normalize(); }
    const exposure = setSky(DAY[A.hour], DAY[B.hour], k, sun, this.light);
    const fA = flats[SITES.indexOf(A.site)], fB = flats[SITES.indexOf(B.site)], near = k < 0.5 ? fA : fB, wide = near.r > 40 ? 52 : near.r > 20 ? 32 : 24;
    const L = this.light, S = L.shadow.camera;
    L.target.position.set(near.x, near.level, near.z); L.position.copy(L.target.position).addScaledVector(sun, 130);
    if (S.right !== wide) { S.left = S.bottom = -wide; S.right = S.top = wide; S.updateProjectionMatrix(); }
    L.updateMatrixWorld(); L.target.updateMatrixWorld();

    /* pointer on the sand */
    this.active += ((this.live ? 1 : 0) - this.active) * Math.min(1, dt * 3);
    this.hitOk = false;
    if (this.live && !this.still) {
      this.ray.setFromCamera(this.pointer, c);
      const o = this.ray.ray.origin, d = this.ray.ray.direction;
      for (let n = 0, u = 0; n < 60 && u < 140; n++) {
        const x = o.x + d.x * u, y = o.y + d.y * u, z = o.z + d.z * u, gap = y - height(x, z);
        if (gap < 0.04) { this.hit.set(x, y, z); this.hitOk = u < 90; break; }
        u += Math.max(0.04, gap * 0.7);
      }
    }
    this.terrain.rake(this.gl, this.hitOk ? this.hit : null, dt);

    /* the works: only the ones near enough to see */
    const names = new Set<Site>([A.site, B.site]);
    for (const [name, x] of this.sites) x.group.visible = names.has(name);
    U.uLampCol.value.setScalar(0); U.uLampAim.value.setScalar(0);
    for (const name of names) {
      const x = this.site(name), first = STOPS.findIndex((q) => q.site === name);
      x.piece!.update({ s, p: s - first, t: this.still ? 20 : t, dt, age, sun, ray: this.ray.ray, pointer: this.soft, active: this.still ? 0 : this.active, cam: c, ratio: this.h * this.ratio });
    }
    // get the next site ready before it is needed
    if (this.speed < 0.6 && age > 3) { const ahead = STOPS.slice(i + 2, i + 5).find((q) => !this.sites.get(q.site)!.piece) ?? STOPS.find((q) => !this.sites.get(q.site)!.piece); if (ahead && (this.idle += dt) > 0.7) { this.idle = 0; this.next(ahead.site); } }
    this.wind.update(c, this.speed, this.h * this.ratio);

    const side = 0.62 * (0.35 + 0.65 * words) * (1 - this.near * 0.6), about = Math.max(0, 1 - Math.abs(s - (STOPS.length - 2)) / 0.75);
    this.lens.render(this.scene, c, exposure, side, tall, ease(about) * 0.55 + this.near * 0.12, this.still ? 0 : 1 - ease(age / 1.8));
    this.pace(dt);
  }

  /** Trade sharpness for smoothness on slower machines. */
  private pace(dt: number) {
    if (++this.frames < 30 || dt >= 0.1 && document.hidden) return;
    this.slow = this.slow * 0.92 + dt * 0.08;
    if (this.frames % 30 === 0 && this.slow > 1 / 42 && this.ratio > 0.6) {
      this.ratio = Math.max(0.6, this.ratio * 0.84); this.fit(); this.slow = 1 / 60;
      if (this.ratio <= 0.75) { this.light.shadow.radius = 1; }
    }
  }
  dispose() {
    for (const x of this.sites.values()) x.piece?.dispose?.();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Points).isPoints) { m.geometry.dispose(); ([] as THREE.Material[]).concat(m.material).forEach((q) => q.dispose()); } });
    this.terrain.dispose(); this.lens.dispose(); this.gl.dispose();
  }
}
