import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { file } from "../data";
import { rng } from "./random";
import { between, damp, ease, lights, stand, type Place, type Studio, type View } from "./studio";
import { MOVES, athlete, repAt } from "./athlete";
import { painter, type Sheet } from "./painter";
import { COURT, FILM, PRICE, SHOWS, TH, TW, fetchPics } from "./shows";

/* The Control Room. A curved wall of screens. It begins as the factory itself: the camera pulls back
   and the whole model turns out to be a picture on the wall. After that the wall plays one show for each project. */
const ROWS = [19, 20, 21, 21, 20, 19], N = ROWS.reduce((a, b) => a + b), R = 11, ARC = 2.16, H = 5.9, BASE = 0.75;
/** The stop where the wall comes into view, and the one before it, where the camera is still inside the picture. */
export const WALL = 6, INSIDE = 5.6;
const rad = Math.PI / 180, wallX = (px: number) => (px / TW - 0.5) * ARC;

export function room(studio: Studio, picture: THREE.Texture): Place {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.1, 120), gl = studio.gl, r = rng(17); scene.background = new THREE.Color(0x0b0c0e); scene.fog = new THREE.Fog(0x0b0c0e, 18, 40);
  scene.environment = lights(gl, 0x2a2c30, 0x08090a, 0.5, [[0, 0.12, -1, 40, 9, 0xfff3e6, 2.6], [0, 1, 0.1, 22, 1.2, 0xffd9ae, 5]], 256);

  /* what each screen shows by itself: 64 different tables */
  const rc = document.createElement("canvas"); rc.width = 2048; rc.height = 1664; { const g = rc.getContext("2d")!; for (let i = 0; i < 64; i++) { const x = (i % 8) * 256, y = Math.floor(i / 8) * 208, cols = 3 + Math.floor(r() * 5), rows = 9 + Math.floor(r() * 7), cw = 244 / cols, rh = 168 / rows, tone = ["#dfe3dc", "#e9e4d6", "#d6dde4", "#e4e4e4"][i % 4]; g.fillStyle = tone; g.fillRect(x, y, 256, 208); g.fillStyle = ["#7c8b80", "#8a8168", "#6f8294", "#85878a"][i % 4]; g.fillRect(x, y, 256, 20); g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(x + 8, y + 7, 50 + r() * 70, 6); g.strokeStyle = "rgba(40,45,50,.28)"; g.lineWidth = 1; for (let k = 0; k <= rows; k++) { g.beginPath(); g.moveTo(x + 6, y + 30 + k * rh); g.lineTo(x + 250, y + 30 + k * rh); g.stroke(); } for (let k = 0; k <= cols; k++) { g.beginPath(); g.moveTo(x + 6 + k * cw, y + 30); g.lineTo(x + 6 + k * cw, y + 198); g.stroke(); } for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) if (r() > 0.12) { const w = cw * (0.25 + r() * 0.5); g.fillStyle = r() > 0.95 ? "#c8442c" : "rgba(35,40,45,.62)"; g.fillRect(b ? x + 2 + (b + 1) * cw - w : x + 11, y + 30 + a * rh + rh * 0.32, w, rh * 0.36); } } }
  const tRep = new THREE.CanvasTexture(rc); tRep.colorSpace = THREE.SRGBColorSpace; tRep.anisotropy = 4;

  /* two copies of the wall's picture: one being shown, one being turned to */
  const K = studio.high ? 0.75 : 0.5, sheets = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = TW * K; c.height = Math.round(TH * K); const t = new THREE.Texture<Sheet>(c); t.flipY = false; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = studio.high ? 8 : 4; return { c, t, n: 0, step: 0 }; }), brush = painter(K);
  const film = document.createElement("video"); Object.assign(film, { muted: true, loop: true, playsInline: true, preload: "metadata", crossOrigin: "anonymous", src: file("/media/marwi.mp4") }); const reel = new THREE.VideoTexture(film); reel.colorSpace = THREE.SRGBColorSpace;
  /* the athlete moves all the time, so he gets a small picture of his own instead of repainting the whole wall */
  const court = document.createElement("canvas"), cg = court.getContext("2d")!; court.width = court.height = studio.high ? 560 : 400; const gym = new THREE.CanvasTexture(court); gym.colorSpace = THREE.SRGBColorSpace; gym.generateMipmaps = false; gym.minFilter = THREE.LinearFilter;
  const train = (t: number, step: number) => { const k = court.width / 200; cg.setTransform(1, 0, 0, 1, 0, 0); cg.fillStyle = "#191c20"; cg.fillRect(0, 0, court.width, court.height); cg.setTransform(k * 0.92, 0, 0, k * 0.92, 4 * k, 16 * k); athlete(cg, MOVES[step >> 1], repAt(t)); gym.needsUpdate = true; };

  /* the screens */
  const seat = new Float32Array(N * 4), ang = new Float32Array(N), hgt = new Float32Array(N), wid = new Float32Array(N), row = new Uint8Array(N), state = new Float32Array(N * 2), warmth = new Float32Array(N), rowH = H / 6;
  { let i = 0; ROWS.forEach((n, y) => { for (let k = 0; k < n; k++, i++) { row[i] = y; ang[i] = ((k + 0.5) / n - 0.5) * ARC; hgt[i] = BASE + H - (y + 0.5) * rowH; wid[i] = (R * ARC) / n; seat.set([k / n, 1 - (y + 1) / 6, 1 / n, 1 / 6], i * 4); } }); }
  const aS = new THREE.InstancedBufferAttribute(state, 2); aS.setUsage(THREE.DynamicDrawUsage); const rnd = new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, () => r()), 1), face = new THREE.PlaneGeometry(1, 1); face.setAttribute("seat", new THREE.InstancedBufferAttribute(seat, 4)); face.setAttribute("st", aS); face.setAttribute("rnd", rnd);
  const uni = { tRep: { value: tRep }, tA: { value: sheets[0].t }, tB: { value: sheets[1].t }, tP: { value: picture }, tV: { value: reel }, uSee: { value: new THREE.Matrix4() }, uPlain: { value: new THREE.Vector2(1, 1) }, uFilm: { value: new THREE.Vector4() }, tG: { value: gym }, uGym: { value: new THREE.Vector4() }, uT: { value: 0 }, uGain: { value: 1 }, uJoin: { value: 0 } };
  const screenMat = (mirror: boolean) => new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide,
    vertexShader: "attribute vec4 seat; attribute vec2 st; attribute float rnd; varying vec2 vUv; varying vec4 vSeat; varying vec2 vSt; varying float vR; varying vec3 vW; void main() { vUv = uv; vSeat = seat; vSt = st; vR = rnd; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = vec3(w.x, abs(w.y), w.z); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D tRep, tA, tB, tP, tV, tG; uniform mat4 uSee; uniform vec2 uPlain; uniform vec4 uFilm, uGym; uniform float uT, uGain, uJoin; varying vec2 vUv; varying vec4 vSeat; varying vec2 vSt; varying float vR; varying vec3 vW;
      vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
      void main() { vec2 u = vUv, e = min(u, 1. - u); float rim = ${mirror ? "1." : "smoothstep(0., .012, e.x) * smoothstep(0., .014, e.y)"}; rim = mix(rim, 1., uJoin);
        float id = floor(vR * 63.99); vec2 ru = (vec2(mod(id, 8.), floor(id / 8.)) + u) / 8.; float roll = fract(vR * 7.3 + uT * .02 * (vR - .3)), on = step(.04, fract(vR * 13.7 + floor(uT * (1. + vR * 2.)) * .137));
        vec3 rep = ${mirror ? "textureLod(tRep, ru, 3.2 + vW.y * .75)" : "texture2D(tRep, ru)"}.rgb; rep *= (.15 + .12 * vR) * (.82 + .18 * on) * (.9 + .1 * sin((u.y + roll) * 6.28)); rep = mix(rep, rep * vec3(3.6, 3.5, 3.2), vSt.y);
        // the factory, painted on to the wall from where the camera first stood
        vec4 q = uSee * vec4(vW, 1.); vec2 pu = q.xy / q.w * .5 + .5; vec2 pe = smoothstep(vec2(-.001), vec2(.001), pu) * smoothstep(vec2(-.001), vec2(.001), 1. - pu); bool two = vSt.x > .5;
        vec3 o = mix(rep, lin(texture2D(tP, pu).rgb) * 1.02, pe.x * pe.y * (two ? uPlain.y : uPlain.x));
        vec2 w = vSeat.xy + u * vSeat.zw; vec4 a = ${mirror ? "textureLod(tA, w, 2.2 + vW.y * .75)" : "texture2D(tA, w)"}, b = ${mirror ? "textureLod(tB, w, 2.2 + vW.y * .75)" : "texture2D(tB, w)"}, c = two ? b : a;
        float inFilm = step(uFilm.x, w.x) * step(w.x, uFilm.y) * (two ? uFilm.w : uFilm.z); if (inFilm > 0.) c.rgb = mix(c.rgb, texture2D(tV, vec2((w.x - uFilm.x) / (uFilm.y - uFilm.x), w.y)).rgb, inFilm);
        float inGym = step(uGym.x, w.x) * step(w.x, uGym.y) * (two ? uGym.w : uGym.z); if (inGym > 0.) c.rgb = texture2D(tG, vec2((w.x - uGym.x) / (uGym.y - uGym.x), w.y)).rgb;
        o = mix(o, c.rgb, c.a); gl_FragColor = vec4(o * uGain * rim${mirror ? " * (.34 * exp(-vW.y * .3))" : ""}, 1.); }` });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  const wall = new THREE.InstancedMesh(face, screenMat(false), N), under = new THREE.InstancedMesh(face, screenMat(true), N); wall.frustumCulled = under.frustumCulled = false; under.instanceMatrix = wall.instanceMatrix; const flip = new THREE.Group(); flip.scale.y = -1; flip.add(under); scene.add(wall, flip);
  const shell = new THREE.MeshPhysicalMaterial({ color: 0x17181b, roughness: 0.45, metalness: 0.4 }), backs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -0.52), shell, N); backs.frustumCulled = false; scene.add(backs);

  /* the room */
  const arc = (inner: number, outer: number, half: number, y: number, h: number, mat: THREE.Material) => { const s = new THREE.Shape(); s.absarc(0, 0, outer, Math.PI / 2 - half, Math.PI / 2 + half, false); s.absarc(0, 0, inner, Math.PI / 2 + half, Math.PI / 2 - half, true); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 90 }).rotateX(-Math.PI / 2), mat); m.position.y = y; scene.add(m); return m; };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0c0e, transparent: true, opacity: 0.36 })); floor.renderOrder = 2; scene.add(floor);
  arc(R - 0.25, R + 0.5, 1.13, 0.32, 0.3, shell); arc(R - 0.12, R + 0.7, 1.13, BASE + H + 0.06, 0.22, shell); const lamp = new THREE.MeshBasicMaterial(); arc(R - 0.27, R - 0.24, 1.12, 0.33, 0.025, lamp);
  const rings = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial());
  for (let i = 0; i < 4; i++) { const a = 3.2 + i * 2.1; arc(a, a + 0.07, 1.0, 7.4, 0.03, rings[i]); }
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x1c1613, roughness: 0.62, clearcoat: 0.05 }), dark = new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.5 }), glow = Array.from({ length: 4 }, (_, i) => new THREE.MeshBasicMaterial({ map: (() => { const t = tRep.clone(); t.repeat.set(1 / 8, 1 / 8); t.offset.set(i / 8, i / 8); t.needsUpdate = true; return t; })(), color: new THREE.Color(0.24, 0.23, 0.215) })), solid = new RoundedBits();
  const desks = new THREE.Group(); scene.add(desks);
  for (const [rad, half, count] of [[5.6, 0.72, 5], [2.9, 0.95, 4]] as const) {
    const dz = rad === 5.6 ? 0 : 1.1, top = arc(rad, rad + 0.75, half, 0.72, 0.045, wood), front = arc(rad + 0.66, rad + 0.7, half, 0, 0.7, dark); top.position.z = front.position.z = dz;
    for (let i = 0; i < count; i++) { const a = ((i + 0.5) / count - 0.5) * half * 1.8, set = new THREE.Group(); set.position.set(Math.sin(a) * (rad + 0.42), 0.77, -Math.cos(a) * (rad + 0.42) + dz); set.rotation.y = -a;
      for (const s of [-0.32, 0.32]) { const m = new THREE.Mesh(solid.box(0.58, 0.34, 0.03), dark); m.position.set(s, 0.32, 0); m.rotation.y = -s * 0.5; const g = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.31), glow[(i * 2 + (s > 0 ? 1 : 0)) % 4]); g.position.z = 0.017; m.add(g); const leg = new THREE.Mesh(solid.box(0.05, 0.2, 0.05), dark); leg.position.set(s, 0.08, -0.02); set.add(m, leg); }
      const keys = new THREE.Mesh(solid.box(0.42, 0.015, 0.14), dark); keys.position.set(0, 0.01, 0.24); set.add(keys); desks.add(set);
      const ch = new THREE.Group(), b = rad - 0.42; ch.position.set(Math.sin(a) * b, 0, -Math.cos(a) * b + dz); ch.rotation.y = -a + (r() - 0.5) * 0.7; const back = new THREE.Mesh(solid.box(0.46, 0.6, 0.06), dark); back.position.set(0, 0.86, 0.22); back.rotation.x = 0.12; const sit = new THREE.Mesh(solid.box(0.48, 0.08, 0.46), dark); sit.position.y = 0.48; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), shell); post.position.y = 0.26; ch.add(back, sit, post); for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(solid.box(0.3, 0.03, 0.045), shell); f.position.set(Math.cos((k * Math.PI * 2) / 5) * 0.15, 0.06, Math.sin((k * Math.PI * 2) / 5) * 0.15); f.rotation.y = (-k * Math.PI * 2) / 5; ch.add(f); } desks.add(ch); }
  }
  merge(desks);
  const dust = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) dust.set([(r() - 0.5) * 18, r() * 6.5, -r() * 11 + 3], i * 3); const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dust, 3)); const motes = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffe9cf, size: 0.016, transparent: true, opacity: 0.32, depthWrite: false })); scene.add(motes);

  /* the wall is not flat: each show pushes its own screens forward. In metres: towards the room, and up. */
  const within = (i: number, x0: number, x1: number, y0 = 0, y1 = TH) => { const x = (ang[i] / ARC + 0.5) * TW, y = ((BASE + H - hgt[i]) / H) * TH; return x > x0 && x < x1 && y > y0 && y < y1; };
  const FORM: Record<string, (i: number) => [number, number]> = {
    drivechat: (i) => [within(i, 1590, 2120) ? 0.7 : 0, 0],
    "ideal-home": (i) => [row[i] % 2 ? 0.5 : 0, (2.5 - row[i]) * 0.07],
    indicator: (i) => { const c = PRICE[Math.min(PRICE.length - 1, Math.max(0, Math.floor((ang[i] / ARC + 0.5) * PRICE.length)))], y = BASE + 0.35 + ((c.a + c.b) / 200) * (H - 0.75); return [1.25 * Math.exp(-((hgt[i] - y) ** 2) / 1.3), 0]; },
    branchboard: (i) => [within(i, 1610, 2270, 180, 760) ? 0.8 : within(i, 2520, 3150) ? 0.45 : within(i, 3330, 3950, 180, 760) ? 1.1 : 0, 0],
    alpha: (i) => [Math.exp(-(((ang[i] - wallX(2090)) * R) ** 2) / 3), 0],
    marwi: (i) => [within(i, 2300, 2960) ? 0.8 : 0.35 * Math.cos((ang[i] / ARC + 0.5) * Math.PI * 14) ** 2, 0],
  };
  const forms = SHOWS.map((s) => { const f = FORM[s.id], o = new Float32Array(N * 2); if (f) for (let i = 0; i < N; i++) o.set(f(i), i * 2); return o; });

  let tall = false, cur = 0, now = 0, shown = 0, coming = false, k = 1, span = 1.5, clock = 0, ring = 99, drawn = -1, wantFilm = false; const start: View = { x: 0, y: 3.7, z: -R, up: 0, turn: 0, far: 7.7, fov: 38, right: 0, lift: 0 }, views: View[] = [];
  const soft = new THREE.Vector2(), hit = new THREE.Vector3(0, 99, 0), from = new THREE.Vector2(0, 3.7), drop = new THREE.Vector2(), ray = new THREE.Raycaster(), delay = new Float32Array(N), eye = new THREE.PerspectiveCamera(), lamps = SHOWS.map((s) => new THREE.Color(s.lamp)), glowing = lamps[0].clone();
  const put = (side: number, n: number, step: number, im: Sheet) => { const s = sheets[side], old = s.t.image; s.t.image = im; s.t.needsUpdate = true; if (old instanceof ImageBitmap && old !== im) old.close(); s.n = n; s.step = step; uni.uPlain.value.setComponent(side, n === 0 ? 1 : 0); };
  /** Have another picture painted, then turn the wall to it. */
  const go = (n: number, step: number, still: boolean) => { now = n; clock = 0; coming = true; const c = sheets[k < 1 ? cur : 1 - cur].c; brush.paint(c, n, step, tall, (im) => { coming = false; turn(n, step, still, im); }); };
  /** The turn starts from where the last touch was. */
  const turn = (n: number, step: number, still: boolean, im: Sheet) => {
    if (k < 1) cur = 1 - cur; const side = 1 - cur, area = n === sheets[cur].n ? SHOWS[n].area?.(step, tall) : undefined; put(side, n, step, im); shown = n; k = 0; clock = 0; span = area ? 0.8 : 1.5; if (still) { cur = side; k = 1; delay.fill(99); return; }
    let m = 0.01; for (let i = 0; i < N; i++) { const y = ((BASE + H - hgt[i]) / H) * TH, x = (ang[i] / ARC + 0.5) * TW, inside = !area || (x + 105 > area[0] && x - 105 < area[1] && y + 85 > area[2] && y - 85 < area[3]); delay[i] = inside ? Math.hypot(ang[i] * R - from.x, hgt[i] - from.y) : -1; m = Math.max(m, delay[i]); }
    for (let i = 0; i < N; i++) delay[i] = delay[i] < 0 ? -9 : (delay[i] / m) * 0.62 + rnd.getX(i) * 0.08;
  };
  /** Paint what is on the wall once more, after a picture has arrived or the window has changed shape. */
  let stale = false; const repaint = () => { stale = true; };
  let soon = 0, asked = false; const wake = () => { if (asked) return; asked = true; void fetchPics((name, el) => { void brush.picture(name, el).then(() => { clearTimeout(soon); soon = window.setTimeout(repaint, 60); }); }); };

  return {
    scene, cam, wake, end: brush.end,
    size(w, h) {
      const aspect = (cam.aspect = w / h), was = tall; tall = aspect < 0.95; const fov = tall ? 44 : 38, v = Math.tan((fov * rad) / 2);
      if (was !== tall) repaint();
      const [x0, x1] = FILM(tall); uni.uFilm.value.x = x0; uni.uFilm.value.y = x1; const [c0, c1] = COURT(tall); uni.uGym.value.x = c0 / TW; uni.uGym.value.y = c1 / TW; start.fov = fov; start.far = tall ? 6.6 : Math.min(7.7, 8.4 / (v * aspect) - 1); start.y = BASE + H / 2;
      // where the camera stands for each show: the middle of the picture, how much wall to see, height, tilt, and how far to the side
      const at = (px: number, wide: number, y: number, up: number, side: number, right = 0.18): View => { const a = wallX(px); return { x: Math.sin(a) * R, y, z: -Math.cos(a) * R, up, turn: -a / rad + side, far: wide / 2 / (v * aspect * (1 - right * 2)) + 1.4, fov, right, lift: 0 }; };
      const up = (wide: number, y = 3.7, tilt = 2, side = 0): View => ({ x: 0, y, z: -R, up: tilt, turn: side, far: Math.max(wide / 2 / (v * aspect), 7.4 / 2 / (v * 0.62)), fov, right: 0, lift: 0.17 });
      const set = tall ? [up(7.6, 3.6, 3), up(6.6), up(6.8, 3.7, 5, 10), up(6.6, 3.7, 3, 12), up(8.5, 3.7, 2, -24), up(6.6), up(6.6, 3.7, -6, 8), up(6.2, 3.6, 0)]
        : [at(2048, 12.6, 3, 1, 0, 0.1), at(2560, 10.4, 3.5, 2, -10), at(2620, 10.8, 3.6, 6, 16), at(2600, 10.4, 3.5, 5, 22), at(2840, 11, 3.6, 0, 34, 0.14), at(2760, 11.4, 3.5, 7, 8), at(2690, 11.2, 3.6, -5, 18), at(2634, 10.6, 3.5, 0, -6)];
      views.splice(0, views.length, ...set);
      Object.assign(eye, { aspect }); eye.near = 0.1; eye.far = 100; stand(eye, start); uni.uSee.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    },
    tap() { ring = 0; drop.set(hit.y < 50 ? Math.atan2(hit.x, -hit.z) * R : 0, hit.y < 50 ? hit.y : 3.7); },
    frame({ s, t, dt, pointer, live, still, focus }) {
      const n = Math.min(SHOWS.length - 1, Math.max(0, Math.round(s) - WALL)), show = SHOWS[n]; clock += dt; ring += dt;
      if (n !== now) { from.set(live && hit.y < 50 ? Math.atan2(hit.x, -hit.z) * R : 0, 3.7); go(n, 0, still); }
      else if (stale && k >= 1 && !coming) { stale = false; if (shown > 0) go(shown, sheets[cur].step, true); }
      else if (show.steps > 1 && k >= 1 && !coming && clock > show.every && !still) { from.set(-6, 5); go(n, (sheets[cur].step + 1) % show.steps, false); }
      k = Math.min(1, k + dt / span); if (k >= 1 && sheets[1 - cur].n === shown && delay[0] !== 99) { cur = 1 - cur; delay.fill(99); }
      const playing = show.id === "marwi"; if (n > 4 && film.preload !== "auto") film.preload = "auto"; if (playing !== wantFilm) { wantFilm = playing; if (playing && !still) void film.play().catch(() => {}); else film.pause(); }
      for (const side of [0, 1]) uni.uFilm.value.setComponent(2 + side, SHOWS[sheets[side].n].id === "marwi" && film.readyState > 2 ? 1 : 0);
      let gymOn = false; for (const side of [0, 1]) { const on = SHOWS[sheets[side].n].id === "alpha"; uni.uGym.value.setComponent(2 + side, on ? 1 : 0); gymOn ||= on && (side === cur || k < 1); }
      if (gymOn && Math.abs(t - drawn) > 0.03) { drawn = t; const on = sheets[k < 1 && SHOWS[shown].id === "alpha" ? 1 - cur : cur]; train(still ? 1.4 : t, SHOWS[on.n].id === "alpha" ? on.step : 0); }

      /* camera: pull back out of the picture, then walk along the wall */
      const i0 = Math.min(SHOWS.length - 1, Math.max(0, Math.floor(s) - WALL)), pull = ease((s - INSIDE - 0.04) / 0.34), v = s < WALL ? between(start, views[0], pull) : between(views[i0], views[Math.min(SHOWS.length - 1, i0 + 1)], ease((s - WALL - i0 - 0.12) / 0.76));
      soft.x = damp(soft.x, live ? pointer.x : still ? 0 : Math.sin(t * 0.2) * 0.35, 2.4, dt); soft.y = damp(soft.y, live ? pointer.y : 0, 2.4, dt); const free = s < WALL ? pull : 1;
      v.turn += soft.x * 5 * free; v.up += soft.y * 1.6 * free; v.far *= 1 - focus * 0.1; stand(cam, v); if (cam.position.y < 1.5) { cam.position.y = 1.5; cam.lookAt(v.x, v.y, v.z); cam.updateMatrixWorld(); }
      if (live) { ray.setFromCamera(pointer, cam); const o = ray.ray.origin, d = ray.ray.direction, a = d.x * d.x + d.z * d.z, b = o.x * d.x + o.z * d.z, c = o.x * o.x + o.z * o.z - R * R, q = Math.sqrt(Math.max(0, b * b - a * c)); hit.copy(o).addScaledVector(d, (-b + q) / a); }

      const join = s < WALL ? 1 - ease((s - INSIDE - 0.05) / 0.2) : 0, hx = Math.atan2(hit.x, -hit.z), to = forms[shown], was = forms[sheets[cur].n]; uni.uJoin.value = join; uni.uT.value = t;
      for (let i = 0; i < N; i++) {
        const near = live && !still && free > 0.9 ? Math.exp(-(((ang[i] - hx) * R) ** 2 + (hgt[i] - hit.y) ** 2) / 2.6) : 0; warmth[i] = damp(warmth[i], near, near > warmth[i] ? 9 : 1.6, dt);
        const w = warmth[i], u = k >= 1 ? 1 : Math.min(1, Math.max(0, (k - delay[i]) / 0.3)), turn = k >= 1 ? 1 : Math.abs(Math.cos(Math.PI * u)), m = k >= 1 ? 1 : ease(u), away = Math.hypot(ang[i] * R - drop.x, hgt[i] - drop.y), splash = ring < 3 ? Math.max(0, 1 - Math.abs(away - ring * 9) / 1.6) * Math.exp(-away * 0.12) : 0;
        state[i * 2] = k >= 1 ? cur : u < 0.5 ? cur : 1 - cur; state[i * 2 + 1] = Math.min(1, w + splash * 0.7);
        const out = w * 0.42 + splash * 0.8 + (k < 1 ? Math.sin(Math.PI * u) * 0.35 : 0) + was[i * 2] + (to[i * 2] - was[i * 2]) * m, up = was[i * 2 + 1] + (to[i * 2 + 1] - was[i * 2 + 1]) * m, far = R - out, near1 = far / R, gap = THREE.MathUtils.lerp(0.965, 1.004, join);
        P.set(Math.sin(ang[i]) * far, hgt[i] + up, -Math.cos(ang[i]) * far); E.set(-(hgt[i] - hit.y) * 0.1 * w, -ang[i] + (ang[i] - hx) * R * 0.09 * w, 0, "YXZ"); Q.setFromEuler(E);
        wall.setMatrixAt(i, M.compose(P, Q, S.set(wid[i] * near1 * gap * Math.max(0.02, turn), rowH * gap, 1))); backs.setMatrixAt(i, M.compose(P, Q, S.set(wid[i] * near1 * gap * 1.02 * Math.max(0.03, turn), rowH * gap * 1.02, 0.09 + out * 0.5)));
      }
      wall.instanceMatrix.needsUpdate = backs.instanceMatrix.needsUpdate = aS.needsUpdate = true; motes.rotation.y = Math.sin(t * 0.03) * 0.2; motes.position.y = Math.sin(t * 0.11) * 0.2; motes.visible = desks.visible = backs.visible = free > 0.02;
      glowing.lerp(lamps[now], still ? 1 : 1 - Math.exp(-dt * 2.5)); lamp.color.copy(glowing).multiplyScalar(1.5); rings.forEach((m, i) => m.color.copy(glowing).multiplyScalar(0.55 + i * 0.14)); scene.environmentIntensity = 0.7;
      const L = studio.look; L.exposure = 1; L.bloom = 0.13; L.ao = 0.4 * free; L.aoSize = 0.6; L.aoTint.setRGB(0, 0, 0); L.focus = v.far; L.blur = still ? 0 : 0.5 * free; L.vignette = 0.2 + 0.15 * free; L.grain = 0.014;
    },
  };
}

/** Things that never move are joined into one mesh per material, so the graphics card gets a handful of orders and not hundreds. */
function merge(group: THREE.Group) {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>(); group.updateMatrixWorld(true);
  group.traverse((o) => { if (o instanceof THREE.Mesh) { const m = o.material as THREE.Material; by.set(m, [...(by.get(m) ?? []), (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld)]); } });
  group.clear(); by.forEach((list, m) => group.add(new THREE.Mesh(mergeGeometries(list), m)));
}

/** Small boxes, shared by size. */
class RoundedBits { private all = new Map<string, THREE.BoxGeometry>(); box(w: number, h: number, d: number) { const k = `${w},${h},${d}`; let g = this.all.get(k); if (!g) this.all.set(k, (g = new THREE.BoxGeometry(w, h, d))); return g; } }
