import * as THREE from "three";
import { rng } from "./random";
import { NAME, between, damp, ease, lights, stand, word, type Place, type Studio, type View } from "./studio";

/* The Sheet. An ordinary spreadsheet, seen from above. Its 560 cells are real blocks: they rise under the pointer,
   become a landscape of values, sort themselves into finished pages, and at last fly off to build the factory. */
const COLS = 28, ROWS = 20, N = COLS * ROWS, D = 0.8, HR = 10;
const GREEN = [0x0a4a2c, 0x0c6b3e, 0x18a05e, 0x7fd6a4], HOT = 0xff5a2a;
const smooth = (x: number) => x * x * (3 - 2 * x), unit = (x: number) => Math.min(1, Math.max(0, x));
/** From this stop on the sheet is empty again and waits for the visitor's own report. */
const BLANK = 14;

/** The factory in 560 blocks: x, top, z, width, height, depth. The finished model has the same walls in the same places. */
function rough(): number[][] {
  const o: number[][] = [], fill = (x: number, y: number, z: number, w: number, h: number, d: number, nx: number, ny: number, nz: number) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) o.push([x + ((i + 0.5) / nx - 0.5) * w, y + ((j + 1) / ny) * h, z + ((k + 0.5) / nz - 0.5) * d, w / nx, h / ny, d / nz]); };
  fill(0, 0, 4, 16, 3, 0.4, 18, 3, 1); fill(0, 0, -4, 16, 3, 0.4, 18, 3, 1); fill(-8, 0, 0, 0.4, 3, 8, 1, 3, 8); fill(8, 0, 0, 0.4, 3, 8, 1, 3, 8);
  for (let i = 0; i < 9; i++) { const x = -8 + (i * 16) / 9; fill(x + 0.44, 3, 0, 0.88, 0.95, 8.3, 1, 1, 8); fill(x + 1.32, 3, 0, 0.88, 0.45, 8.3, 1, 1, 8); }
  fill(-12.4, 0, 2.3, 3.2, 2.9, 3, 4, 3, 4); for (let i = 0; i < 4; i++) fill(-10.6 - (i % 2) * 1.75, 0.6, -2.7 + Math.floor(i / 2) * 1.85, 1.3, 3.6, 1.3, 2, 5, 2);
  for (let i = 0; i < 5; i++) fill(-6 + i * 2, 0, -5.5, 1.6, 0.85, 1, 2, 1, 1); for (const z of [-2, 0.2]) { fill(10.6, 0.25, z, 2.7, 1.1, 0.95, 3, 1, 1); fill(12.4, 0.15, z, 0.7, 0.9, 0.9, 1, 1, 1); }
  for (const [x, z, s] of [[-15.6, 4.1, 1], [-15.4, 0.2, 1.2], [-15.8, -3.6, 0.9], [15.4, -5.6, 1.1], [15.5, -2.2, 0.9], [15.3, 1.6, 1.15], [15.8, 3.9, 0.85], [6.6, -6.9, 1], [9.4, -8.1, 0.9], [-9.4, -7.2, 1.1]]) { fill(x, 0, z, 0.16, 1.1 * s, 0.16, 1, 1, 1); fill(x, 1.1 * s, z, 1.1 * s, 0.24, 1.1 * s, 1, 1, 1); }
  for (let i = 0; i < 20; i++) fill(-16.2 + i * 1.7, 0, 5.95, 0.7, 0.05, 0.12, 1, 1, 1);
  while (o.length < N) { const i = N - o.length; fill(-7 + (i % 9) * 1.7, 0, -2.6 + Math.floor(i / 9) * 0.6, 0.7, 0.9, 0.5, 1, 1, 1); }
  return o.slice(0, N);
}

/** `site` gives the factory's camera, so the last block lands exactly where the finished model stands. */
export function sheet(studio: Studio, site: (o: { s: number }) => View): Place {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 260), gl = studio.gl, r = rng(11);
  const paper = new THREE.Color(0xf4f7f4), stone = new THREE.Color(0xe6e8ea), back = paper.clone(); scene.background = back;
  scene.environment = lights(gl, 0xffffff, 0xc9d2cc, 0.62, [[-0.7, 0.9, 0.3, 16, 12, 0xffffff, 2.4], [1, 0.5, -0.4, 8, 18, 0xeaf6ff, 1.6]], 256); scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight(0xffffff, 2.7); key.position.set(-17, 26, -12); key.castShadow = true; key.shadow.mapSize.setScalar(studio.high ? 2048 : 1024); key.shadow.radius = 0.3; key.shadow.bias = -0.0012; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -21, right: 21, top: 19, bottom: -19, near: 4, far: 72 }); scene.add(key, key.target);

  /* the sheet itself, drawn once and laid over the tops of all the blocks */
  const grid = (cw: number) => { const c = document.createElement("canvas"); c.width = COLS * cw; c.height = ROWS * cw * D; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = gl.capabilities.getMaxAnisotropy(); map.flipY = false; return { cw, c, g: c.getContext("2d")!, map }; };
  // the empty sheet of the last stop is kept ready too: painting it on arrival would stop the page for a moment
  const full = grid(studio.high ? 146 : 92), clean = grid(studio.high ? 96 : 72);
  const val = new Float32Array(N), wave = (x: number, z: number) => Math.sin(x * 0.42 + 1.1) * Math.cos(z * 0.5 - 0.6) * 0.5 + Math.sin(x * 0.17 - z * 0.31 + 2) * 0.5;
  for (let i = 0; i < N; i++) val[i] = Math.min(1, Math.max(0.03, 0.42 + wave(i % COLS, Math.floor(i / COLS)) * 0.42 + (r() - 0.5) * 0.34));
  const paint = (tall: boolean, blank: boolean) => {
    const { cw, c, g, map } = blank ? clean : full, ch = cw * D;
    const f = (px: number, w = 440) => { g.font = `${w} ${(px * cw) / 100}px 'Mona Sans Variable'`; }, x0 = tall ? 10 : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.textBaseline = "middle";
    // the words on the page sit on merged, empty cells
    const free = blank ? [tall ? [11, 3, 7, 16] : [1, 3, 15, 14]] : tall ? [[10, 4, 8, 5], [0, 11, 28, 9]] : [[2, 2, 17, 8], [1, 12, 11, 8]];
    const hole = (x: number, z: number) => free.some(([a, b, w, h]) => x >= a && x < a + w && z >= b && z < b + h);
    for (let i = 0; i < N; i++) {
      const x = i % COLS, z = Math.floor(i / COLS), X = x * cw, Z = z * ch, head = z === 0 || x === x0; if (hole(x, z)) continue;
      if (head) { g.fillStyle = "#e9eeea"; g.fillRect(X, Z, cw, ch); }
      f(head ? 26 : 25, head ? 560 : 440); g.fillStyle = head ? "#4d5b53" : val[i] > 0.86 ? "#c33a12" : "#26332c"; g.textAlign = head ? "center" : "right";
      if (z === 0) { if (x !== x0) g.fillText(String.fromCharCode(65 + ((x - x0 + 25) % 26)), X + cw / 2, Z + ch / 2); }
      else if (x === x0) g.fillText(String(z), X + cw / 2, Z + ch / 2);
      else if (!blank) g.fillText(Math.round(val[i] * 9400 + ((i * 7919) % 613)).toLocaleString("en"), X + cw * 0.9, Z + ch / 2);
      g.strokeStyle = "#cdd6d0"; g.lineWidth = cw * 0.014; g.strokeRect(X, Z, cw, ch);
    }
    const [bx, bz, bw, bh] = free[0];
    if (!blank) { const s = (tall ? 6.7 : 14.6) / word("wide", NAME[0]).width; g.fillStyle = "#0c6b3e"; NAME.forEach((n, i) => { const p = new Path2D(); word("wide", n).draw(p); g.setTransform(s * cw, 0, 0, -s * cw, (bx + (tall ? 0.45 : 0.3)) * cw, (bz * D + (tall ? 0.7 : 0.62) + s * 0.72 + i * s) * cw); g.fill(p); }); g.setTransform(1, 0, 0, 1, 0, 0); }
    // the selection box with its little handle
    g.fillStyle = g.strokeStyle = "#0c6b3e"; g.lineWidth = cw * 0.045; g.strokeRect(bx * cw, bz * ch, bw * cw, bh * ch); g.fillRect((bx + bw) * cw - cw * 0.08, (bz + bh) * ch - cw * 0.08, cw * 0.16, cw * 0.16); map.needsUpdate = true; gl.initTexture(map);
  };

  /* the blocks */
  const sheetMap = { value: full.map };
  const geo = new THREE.BoxGeometry(1, 5, D).translate(0, -2.5, 0), tint = new Float32Array(N * 4), home = new Float32Array(N * 2); // the camera always looks from the front, so the front row is drawn first and hides what lies behind it
  const slot = (i: number) => N - 1 - i; for (let i = 0; i < N; i++) { home[slot(i) * 2] = i % COLS; home[slot(i) * 2 + 1] = Math.floor(i / COLS); }
  const aT = new THREE.InstancedBufferAttribute(tint, 4); aT.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("aT", aT); geo.setAttribute("aC", new THREE.InstancedBufferAttribute(home, 2));
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.12, clearcoatRoughness: 0.4 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.tS = sheetMap;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aT; attribute vec2 aC; varying vec4 vT; varying vec3 vU;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvT = aT; vU = vec3((aC + vec2(position.x + .5, position.z / ${D} + .5)) / vec2(${COLS}., ${ROWS}.), normal.y);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tS; varying vec4 vT; varying vec3 vU;").replace("#include <color_fragment>", `vec3 pg = texture2D(tS, vU.xy).rgb; float ink = (1. - smoothstep(.1, .75, dot(pg, vec3(.3, .6, .1)))) * clamp(2. - vT.a, 0., 1.), am = min(vT.a, 1.); vec3 top = mix(pg, mix(vT.rgb, vec3(1.), ink * .9), am); diffuseColor.rgb = vU.z > .5 ? top : mix(vec3(.86, .9, .87), vT.rgb * .92, am);`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe9ede9, roughness: 0.75 })); floor.receiveShadow = true; scene.add(floor);

  /* the pages, 8 cells by 5, each one a chart */
  const S = 0.5, PX = 8 * S + 0.55, PZ = 5 * S + 0.75, card = () => { const w = PX - 0.24, h = PZ - 0.24, q = 0.2, s = new THREE.Shape(); s.moveTo(-w / 2 + q, -h / 2); s.lineTo(w / 2 - q, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + q); s.lineTo(w / 2, h / 2 - q); s.quadraticCurveTo(w / 2, h / 2, w / 2 - q, h / 2); s.lineTo(-w / 2 + q, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - q); s.lineTo(-w / 2, -h / 2 + q); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + q, -h / 2); return s; };
  const slabs = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(card(), { depth: 0.2, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 0.3 }), 14); slabs.castShadow = slabs.receiveShadow = true; slabs.frustumCulled = false; scene.add(slabs);
  const goal = new Float32Array(N * 3), col: THREE.Color[] = [], start = new Float32Array(N), page = new Uint8Array(N), order = Array.from({ length: N }, (_, i) => i).sort((a, b) => (a % COLS) - (b % COLS) || a - b), pageX: number[] = [], pageZ: number[] = [];
  const arrange = (tall: boolean) => {
    const across = tall ? 3 : 5, rq = rng(4), down = Math.ceil(14 / across); for (let k = 0; k < 14; k++) { pageX[k] = ((k % across) - (across - 1) / 2) * PX; pageZ[k] = (Math.floor(k / across) - (down - 1) / 2) * PZ; }
    for (let k = 0; k < 14; k++) {
      const kind = [0, 2, 1, 3, 0, 4, 0, 1, 3, 2, 0, 4, 2, 1][k], tone = GREEN[[1, 2, 0, 1, 2, 1, 0, 2, 1, 0, 1, 2, 1, 2][k]], bars = Array.from({ length: 8 }, (_, i) => 1 + Math.round(rq() * 2 + (i / 7) * 2)), best = bars.indexOf(Math.max(...bars));
      for (let j = 0; j < 40; j++) {
        const i = order[k * 40 + j], x = j % 8, z = Math.floor(j / 8), up = 4 - z, v = rq(); let h = 0.05, on = false, hot = false;
        if (kind === 0) { on = up < bars[x]; h = on ? 0.42 : 0.05; hot = x === best && on; } // standing bars
        if (kind === 1) { const l = [8, 6, 5, 3, 2][z]; on = x < l; h = on ? 0.42 : 0.05; hot = z === 0 && on; } // ranking
        if (kind === 2) { on = true; h = 0.12 + (0.25 + 0.75 * Math.sin((x / 7) * 2.4 + k) ** 2) * (0.35 + z * 0.16) * 1.5; hot = h > 1.28; } // landscape
        if (kind === 3) { const y = 2 + Math.sin(x * 0.85 + k) * 1.6 + (x - 3.5) * 0.15; on = up <= y; h = on ? 0.18 + Math.max(0, 1 - Math.abs(up - y)) * 0.55 : 0.05; hot = on && y - up < 1 && x > 5; } // filled line
        if (kind === 4) { on = v > 0.25; h = 0.1 + v * 0.5; hot = v > 0.93; } // heat map
        goal.set([pageX[k] + (x - 3.5) * S, h, pageZ[k] + (z - 2) * S], i * 3); page[i] = k;
        const e = new THREE.Color(on ? tone : 0xe4ebe6); if (on && kind === 4) e.lerp(new THREE.Color(0xdff3e7), 1 - v); if (on && kind === 2) e.lerp(new THREE.Color(GREEN[3]), Math.min(1, h * 0.55)); if (hot) e.set(HOT); col[i] = e; start[i] = (k / 14) * 0.72 + v * 0.28;
      }
    }
  };

  /* where every block lands when the factory goes up: low ones first */
  const site6 = rough(), land = new Float32Array(N * 6), when = new Float32Array(N), coat: THREE.Color[] = [], mixed = Array.from({ length: N }, (_, i) => ({ i, v: r() })).sort((a, b) => a.v - b.v).map((o) => o.i);
  site6.forEach((b, n) => { const i = mixed[n], v = r(); land.set(b, i * 6); when[i] = (Math.max(0, b[1]) / 4.2) * 0.52 + v * 0.12; coat[i] = new THREE.Color(v > 0.95 ? HOT : GREEN[b[1] > 3 ? (v > 0.5 ? 3 : 2) : Math.floor(v * 3)]); });

  let tall: boolean | null = null, blank = false, near = 30, aspect = 1.7, ring = 99, force = 0;
  const views: View[] = [], hand = new THREE.Vector3(99, 0, 99), drop = new THREE.Vector3(), soft = new THREE.Vector2(), ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler(), low = new THREE.Color(0xbfe8d0), mid = new THREE.Color(0x0f7d49), hot = new THREE.Color(HOT), t1 = new THREE.Color(), lerp = THREE.MathUtils.lerp;
  return {
    scene, cam,
    size(w, h) {
      const now = w / h < 0.95; aspect = cam.aspect = w / h; if (now !== tall) { tall = now; paint(now, false); paint(now, true); arrange(now); }
      const v = Math.tan((28 * Math.PI) / 360), fit = (wide: number, high: number, right = 0, lift = 0) => Math.max(wide / 2 / (v * aspect * (1 - right * 2)), high / 2 / (v * (1 - lift * 2)));
      near = now ? (ROWS * D * 0.94) / 2 / v : Math.min((ROWS * D * 0.95) / 2 / v, Math.max(13.7 / 2 / v, (COLS * 0.95) / 2 / (v * aspect))); const half = near * v;
      views[0] = { x: now ? 0.05 : half * aspect - COLS / 2, y: 0, z: half - (ROWS * D) / 2, up: 89.9, turn: 0, far: near, fov: 28, right: 0, lift: 0 };
      views[1] = now ? { x: 1, y: 0.8, z: 0, up: 44, turn: 26, far: fit(20, 12, 0, 0.17), fov: 28, right: 0, lift: 0.17 } : { x: 0.4, y: 0.4, z: 0.4, up: 35, turn: 30, far: fit(24, 13, 0.19), fov: 28, right: 0.18, lift: 0.03 };
      views[2] = now ? { x: 0, y: 0, z: 0, up: 52, turn: 16, far: fit(15.5, 15, 0, 0.17), fov: 28, right: 0, lift: 0.17 } : { x: 0, y: 0, z: 0.2, up: 47, turn: 22, far: fit(26, 11.5, 0.16), fov: 28, right: 0.165, lift: 0 };
      views[3] = { x: pageX[HR], y: 0.9, z: pageZ[HR] - (now ? 0.1 : 0), up: now ? 34 : 31, turn: now ? 20 : 24, far: now ? fit(6.4, 5.4, 0, 0.19) : fit(7.6, 5.2, 0.17), fov: 28, right: now ? 0 : 0.13, lift: now ? 0.25 : 0 };
    },
    tap() { ring = 0; drop.copy(hand); },
    frame({ s, t, dt, pointer, live, still, focus }) {
      if (s >= BLANK !== blank) { blank = !blank; sheetMap.value = (blank ? clean : full).map; }
      const at = blank ? 0 : s, rise = ease(at / 0.92), sort = unit((at - 1.12) / 0.76), build = unit((at - 3.1) / 0.62), close = ease(at - 2) * (1 - ease(build * 2.2)), lying = 1 - ease(at); ring += dt;
      soft.x = damp(soft.x, live ? pointer.x : 0, 3, dt); soft.y = damp(soft.y, live ? pointer.y : 0, 3, dt); force = damp(force, live || !still ? 1 : 0, 2, dt);

      let v = at < 1 ? between(views[0], views[1], ease(at)) : at < 2 ? between(views[1], views[2], ease(at - 1)) : between(views[2], views[3], ease(at - 2));
      if (at > 3.04) v = between(v, site({ s: at }), ease((at - 3.04) / 0.64));
      v.turn += soft.x * 5 * (1 - lying) * (1 - build); v.up = Math.min(89.9, v.up + soft.y * 2 * (1 - lying) * (1 - build)); v.far *= 1 - focus * 0.12; stand(cam, v);

      if (live) { ray.setFromCamera(pointer, cam); const hit = ray.ray.intersectPlane(ground, P); if (hit) hand.lerp(hit, hand.x > 90 ? 1 : 1 - Math.exp(-dt * 11)); }
      else if (!still) hand.lerp(P.set((tall ? 0 : 9) + Math.cos(t * 0.45) * (tall ? 2.4 : 3), 0, tall ? -6.9 : Math.sin(t * 0.7) * 3.6), 1 - Math.exp(-dt * 1.6));
      for (let i = 0; i < N; i++) {
        const x0 = (i % COLS) - (COLS - 1) / 2, z0 = (Math.floor(i / COLS) - (ROWS - 1) / 2) * D, v = val[i], j = i * 3, q = i * 6, a4 = slot(i) * 4;
        const hill = Math.exp(-((x0 - hand.x) ** 2 + (z0 - hand.z) ** 2) / 5.5) * (0.55 + v * 1.5) * force * (1 - sort), dr = Math.hypot(x0 - drop.x, z0 - drop.z), splash = ring < 4 ? Math.max(0, 1 - Math.abs(dr - ring * 9) / 1.7) * Math.exp(-dr * 0.07) * 1.5 : 0;
        const w = smooth(unit(rise * 1.9 - ((x0 / COLS + 0.5) * 0.55 + (0.5 - z0 / (ROWS * D)) * 0.35))), h0 = (0.12 + v * v * 4.1) * w + hill * (1 - w * 0.4) + splash * (1 - sort);
        // from the landscape to the pages
        let k = unit((sort * 1.7 - start[i]) / 0.7); k = k * k * k * (k * (k * 6 - 15) + 10);
        const hop = Math.sin(Math.PI * k) * (2.6 + v * 2.2), lifted = page[i] === HR ? close * 0.9 : 0, touch = live && k > 0.99 ? Math.exp(-((goal[j] - hand.x) ** 2 + (goal[j + 2] - hand.z) ** 2) / 1.6) * 0.5 : 0, bounce = ring < 4 && k > 0.99 ? splash * 0.4 : 0;
        let x = lerp(x0, goal[j], k), y = lerp(h0, 0.26 + goal[j + 1] * (1 + touch * 1.6) + lifted + bounce, k) + hop, z = lerp(z0, goal[j + 2], k), sx = 1 - k * (1 - S * 0.93), sz = 1 - k * (1 - (S * 0.93) / D), sy = k > 0.985 ? goal[j + 1] / 5 + 0.004 : lerp(1, 0.14, Math.min(1, k * 3)), spin = hop * 0.12;
        // from the pages to the factory
        let b = unit((build - when[i]) / 0.34); b = b * b * (3 - 2 * b);
        if (b > 0) { const arch = Math.sin(Math.PI * b); x = lerp(x, land[q], b); y = lerp(y, land[q + 1], b) + arch * (3.4 + v * 4.6); z = lerp(z, land[q + 2], b); sx = lerp(sx, land[q + 3] * 0.985, b); sy = lerp(sy, land[q + 4] / 5, b); sz = lerp(sz, (land[q + 5] * 0.985) / D, b); spin = arch * 1.1; }
        SC.set(sx, sy, sz); E.set(spin * (v - 0.5), spin * (v - 0.4), spin * (v - 0.6) * (b > 0 ? 1 : 0)); mesh.setMatrixAt(slot(i), M.compose(P.set(x, y, z), Q.setFromEuler(E), SC));
        const a = Math.min(1, h0 / 1.5), hgt = Math.min(1, h0 / 3.9); t1.copy(low).lerp(mid, smooth(Math.min(1, hgt * 1.7))); if (hgt > 0.72) t1.lerp(hot, smooth(Math.min(1, (hgt - 0.72) / 0.03))); t1.lerp(col[i], smooth(k)).lerp(coat[i], b);
        tint[a4] = t1.r; tint[a4 + 1] = t1.g; tint[a4 + 2] = t1.b; tint[a4 + 3] = Math.max(smooth(a) * 0.96, Math.min(1, k * 2.2)) + k;
      }
      mesh.instanceMatrix.needsUpdate = aT.needsUpdate = true;
      // the pages slide together and become the base of the model
      const base = ease(build * 1.7), sink = lerp(-0.02, -0.9, base); floor.position.y = sink; back.copy(paper).lerp(stone, base);
      for (let k = 0; k < 14; k++) { const u = Math.max(0.001, ease((sort * 1.7 - (k / 14) * 0.72) / 0.5)), up = k === HR ? close * 0.9 : 0; P.set(lerp(pageX[k], ((k % 7) - 3) * (34 / 7), base), lerp(-0.02 + up, -0.77, base), lerp(pageZ[k], 2.2 + (Math.floor(k / 7) - 0.5) * 11.5, base)); SC.set(lerp(u, 34 / 7 / (PX - 0.16), base), lerp(u, 0.9 / 0.28, base), lerp(u, 11.5 / (PZ - 0.16), base)); slabs.setMatrixAt(k, M.compose(P, Q.identity(), SC)); }
      slabs.instanceMatrix.needsUpdate = true; slabs.visible = sort > 0;
      const L = studio.look; L.exposure = 0.98; L.bloom = 0.04; L.ao = 0.8; L.aoSize = 1; L.aoTint.setRGB(0.05, 0.16, 0.1); L.focus = v.far; L.blur = still ? 0 : (0.35 + close * 1.5) * (1 - lying) + 1.1 * Math.sin(Math.PI * unit(at)); L.vignette = 0.1; L.grain = 0.01;
    },
  };
}
