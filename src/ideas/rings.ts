import "@fontsource/amiri/arabic-700.css";
import * as THREE from "three";
import { rng } from "../world/random";
import { damp, ease, lights, type MakeIdea } from "./studio";

/* Idea 2. A precision instrument after the brass astrolabes of the old Muslim scientists.
   Its rings turn every way until you scroll: then they click into one plane and the 122 marks on the rim read out. */
const N = 122, TAU = Math.PI * 2;
interface Ring { a: number; b: number; deep: number; metal: "blue" | "brass" | "steel"; axis: number; lean: number; turn: number; cut: (g: CanvasRenderingContext2D, w: number, h: number) => void; teeth?: number }
const digits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
const ticks = (g: CanvasRenderingContext2D, w: number, n: number, y: number, h: (i: number) => number, t: (i: number) => number) => { for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * w; g.fillRect(x - t(i) / 2, y, t(i), h(i)); } };
const RINGS: Ring[] = [
  { a: 5.1, b: 6, deep: 0.34, metal: "blue", axis: 0.35, lean: 1.02, turn: 0.05, cut(g, w, h) { ticks(g, w, N, h * 0.7, (i) => (i % 10 === 0 ? h * 0.24 : h * 0.15), (i) => (i % 10 === 0 ? 9 : 4)); g.fillRect(0, h * 0.67, w, 3); g.fillRect(0, h * 0.06, w, 3); g.font = `700 ${h * 0.46}px Amiri`; g.textAlign = "center"; for (let i = 0; i < N - 5; i += 10) g.fillText(digits(i || N), ((i + 0.5) / N) * w, h * 0.5); } },
  { a: 4.72, b: 4.96, deep: 0.5, metal: "brass", axis: 1.9, lean: -0.74, turn: -0.09, teeth: 120, cut(g, w, h) { g.fillRect(0, h * 0.45, w, h * 0.1); } },
  { a: 3.86, b: 4.58, deep: 0.26, metal: "steel", axis: 1.15, lean: 1.28, turn: 0.08, cut(g, w, h) { ticks(g, w, 360, h * 0.74, (i) => (i % 15 === 0 ? h * 0.2 : h * 0.11), () => 3); g.lineWidth = 3; for (let i = 0; i < 24; i++) { const x = ((i + 0.5) / 24) * w; g.beginPath(); g.arc(x, h * 1.02, h * 0.82, Math.PI, TAU); g.stroke(); } g.fillRect(0, h * 0.1, w, 3); } },
  { a: 3.56, b: 3.74, deep: 0.46, metal: "brass", axis: 2.6, lean: 0.92, turn: -0.13, cut() {} },
  { a: 2.68, b: 3.42, deep: 0.26, metal: "blue", axis: 0.8, lean: -1.12, turn: 0.11, cut(g, w, h) { const r = rng(7); for (let i = 0; i < 90; i++) { const x = r() * w, y = h * (0.18 + r() * 0.64), s = 2 + r() * r() * 9; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, q = k % 2 ? s * 0.35 : s; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); } g.fillRect(0, h * 0.08, w, 4); g.fillRect(0, h * 0.9, w, 4); } },
  { a: 2.34, b: 2.54, deep: 0.5, metal: "steel", axis: 2.2, lean: 1.2, turn: -0.17, teeth: 60, cut(g, w, h) { g.fillRect(0, h * 0.46, w, h * 0.08); } },
  { a: 1.42, b: 2.2, deep: 0.24, metal: "brass", axis: 1.5, lean: -0.86, turn: 0.15, cut(g, w, h) { ticks(g, w, 60, h * 0.7, (i) => (i % 5 === 0 ? h * 0.22 : h * 0.13), (i) => (i % 5 === 0 ? 12 : 6)); g.font = `700 ${h * 0.5}px Amiri`; g.textAlign = "center"; for (let i = 0; i < 12; i++) g.fillText(digits(i * 5 || 60), ((i * 5 + 0.5) / 60) * w, h * 0.5); g.fillRect(0, h * 0.08, w, 5); } },
];

export const rings: MakeIdea = (studio) => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 200), gl = studio.gl; scene.background = new THREE.Color(0x05080b);
  scene.environment = lights(gl, 0x1c2a36, 0x05070a, 0.55, [[-1, 0.9, 0.5, 5, 22, 0xfff0dc, 13], [1, 0.35, 0.75, 2.2, 26, 0xcfe2ff, 15], [0.1, -1, 0.5, 24, 3, 0x7fb4ff, 3.5], [0.25, 1, -0.4, 20, 4, 0xffffff, 8], [-0.4, 0.1, 1, 1.2, 20, 0xffffff, 6], [0.45, 0.3, 1, 13, 11, 0xdce8ff, 1.5]], studio.high ? 512 : 256);
  const root = new THREE.Group(); scene.add(root);

  const uP = { value: 0 }, tex: { r: Ring; c: HTMLCanvasElement; t: THREE.CanvasTexture }[] = [];
  const plate = (r: Ring) => {
    const c = document.createElement("canvas"); c.width = studio.high ? 8192 : 4096; c.height = Math.round(((r.b - r.a) / (TAU * (r.a + r.b) / 2)) * c.width); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; tex.push({ r, c, t });
    const look = { blue: [0x0c2f7d, 0.27], brass: [0xd9a04a, 0.22], steel: [0xc4ccd4, 0.24] }[r.metal];
    const m = new THREE.MeshPhysicalMaterial({ color: look[0], roughness: look[1], metalness: 1, envMapIntensity: r.metal === "blue" ? 2.7 : 1.2 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tCut: { value: t }, uR: { value: new THREE.Vector2(r.a, r.b) }, uFill: { value: new THREE.Color(r.metal === "blue" ? 0xe9eef2 : 0x0a0c0f) }, uP });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO, vON;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position; vON = normal;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vO, vON; uniform sampler2D tCut; uniform vec2 uR; uniform vec3 uFill; uniform float uP;
        float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); } float hair(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)) - .5; }
        float cut(vec2 p) { float u = .25 - atan(p.y, p.x) / 6.2831853; vec2 k = vec2(u, (length(p) - uR.x) / (uR.y - uR.x)); vec2 dx = dFdx(k), dy = dFdy(k); dx.x -= floor(dx.x + .5); dy.x -= floor(dy.x + .5); return textureGrad(tCut, k, dx, dy).r; }`)
        .replace("#include <color_fragment>", `float face = smoothstep(.9, .99, abs(vON.z)), rr = length(vO.xy); float e = cut(vO.xy) * face; diffuseColor.rgb = mix(diffuseColor.rgb, uFill, e * .92);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .55, e);")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          // turned on a lathe: hair lines run round the ring, and the engraving has walls
          vec2 rad = vO.xy / rr; float fine = 1. - smoothstep(.004, .03, fwidth(rr)); vec3 lean = vec3(rad * (hair(rr * 90.) * .16 + hair(rr * 330.) * .2 * fine) * face, 0.);
          vec2 st = vec2(.012, 0.); vec2 wall = vec2(cut(vO.xy + st) - cut(vO.xy - st), cut(vO.xy + st.yx) - cut(vO.xy - st.yx)) * face; lean += vec3(wall * .5, 0.);
          normal = normalize(normal + (vRing * lean));`)
        .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, ${r.metal === "blue" ? ".55" : ".2"}, e);`);
      s.vertexShader = s.vertexShader.replace("varying vec3 vO, vON;", "varying vec3 vO, vON; varying mat3 vRing;").replace("vO = position;", "vRing = normalMatrix; vO = position;"); s.fragmentShader = s.fragmentShader.replace("varying vec3 vO, vON;", "varying vec3 vO, vON; varying mat3 vRing;");
    };
    m.customProgramCacheKey = () => `ring-${r.metal === "blue"}`; return m;
  };
  const engrave = () => { for (const { r, c, t } of tex) { const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = g.strokeStyle = "#fff"; r.cut(g, c.width, c.height); t.needsUpdate = true; } };
  const body = (a: number, b: number, d: number) => {
    const k = Math.min(0.055, (b - a) * 0.22), h = d / 2, p: THREE.Vector2[] = [], arc = (x: number, y: number, from: number) => { for (let i = 0; i <= 5; i++) { const q = from + (i / 5) * (Math.PI / 2); p.push(new THREE.Vector2(x + Math.cos(q) * k, y + Math.sin(q) * k)); } };
    arc(b - k, -h + k, -Math.PI / 2); arc(b - k, h - k, 0); arc(a + k, h - k, Math.PI / 2); arc(a + k, -h + k, Math.PI); p.push(p[0].clone());
    return new THREE.LatheGeometry(p, 220).rotateX(Math.PI / 2);
  };
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd3dae0, metalness: 1, roughness: 0.16 }), brass = new THREE.MeshPhysicalMaterial({ color: 0xdfa64e, metalness: 1, roughness: 0.18 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const parts = RINGS.map((r) => {
    const g = new THREE.Group(), m = new THREE.Mesh(body(r.a, r.b, r.deep), plate(r)); g.add(m); root.add(g);
    if (r.teeth) { const sh = new THREE.Shape(); sh.moveTo(-0.075, 0); sh.lineTo(-0.035, 0.13); sh.lineTo(0.035, 0.13); sh.lineTo(0.075, 0); const t = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(sh, { depth: r.deep * 0.62, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, r.b - 0.02, -r.deep * 0.31), r.metal === "brass" ? brass : steel, r.teeth); for (let i = 0; i < r.teeth; i++) t.setMatrixAt(i, M.makeRotationZ((i / r.teeth) * TAU)); g.add(t); }
    g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); return { r, g, axis: new THREE.Vector3(Math.cos(r.axis), Math.sin(r.axis), 0) };
  });
  // the first ring has a screw at every tenth mark
  const dome = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 20, 14).scale(1, 1, 0.6), brass, 13); for (let i = 0; i < 13; i++) { const a = ((i * 10 + 5.5) / N) * TAU; dome.setMatrixAt(i, M.makeTranslation(Math.cos(a) * 5.27, Math.sin(a) * 5.27, 0.17)); } parts[0].g.add(dome);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.98, 96, 64), new THREE.MeshPhysicalMaterial({ color: 0xe8edf1, metalness: 1, roughness: 0.035 })); core.castShadow = core.receiveShadow = true; root.add(core);
  /* 122 pins on the rim: a round bar chart, made of metal */
  const r = rng(33), len = Array.from({ length: N }, (_, i) => 0.32 + (0.5 + 0.5 * Math.sin(i * 0.19 + 1)) * (0.5 + 0.5 * Math.sin(i * 0.071)) * 1.25 + r() * 0.62);
  const pin = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.042, 0.042, 1, 14).translate(0, 0.5, 0), steel, N), bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 24, 16), brass, N); pin.castShadow = bead.castShadow = true; pin.frustumCulled = bead.frustumCulled = false; parts[0].g.add(pin, bead);
  const glow = new Float32Array(N), warm = new THREE.Color(0xffa63d), plain = new THREE.Color(0xffffff), mix = new THREE.Color();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(160, 100), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { uP }, vertexShader: "varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 q; uniform float uP; void main() { float d = length((q - vec2(10., 3.)) * vec2(.8, 1.)); gl_FragColor = vec4(mix(vec3(.0035, .006, .009), vec3(.03, .062, .085), exp(-d * d / 420.)), 1.); }" })); wall.position.z = -22; scene.add(wall);
  const key = new THREE.DirectionalLight(0xfff0de, 2.4); key.position.set(-9, 13, 15); key.castShadow = true; key.shadow.mapSize.setScalar(studio.high ? 2048 : 1024); key.shadow.radius = 0.16; key.shadow.bias = -0.0016; key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 8, far: 36 }); root.add(key, key.target);
  /* dust in the beam */
  const K = 260, spot = new Float32Array(K * 3), seed = new Float32Array(K); for (let i = 0; i < K; i++) { spot.set([(r() - 0.5) * 34, (r() - 0.5) * 20, (r() - 0.4) * 22], i * 3); seed[i] = r(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(spot, 3)); dg.setAttribute("s", new THREE.BufferAttribute(seed, 1)); const uT = { value: 0 }, uPx = { value: 1 };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uPx }, vertexShader: "attribute float s; uniform float uT, uPx; varying float a; void main() { vec3 p = position; p.x += sin(uT * .11 + s * 40.) * 1.2; p.y += mod(uT * (.05 + s * .12) + s * 20., 20.) - 10. - position.y * .5; vec4 v = viewMatrix * vec4(p, 1.); float f = abs(-v.z - 27.); a = (.25 + .75 * sin(uT * (.4 + s) + s * 60.)) * .5 / (1. + f * .5); gl_PointSize = uPx * (1.6 + f * .85) * (.5 + s); gl_Position = projectionMatrix * v; }", fragmentShader: "varying float a; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .86, .7) * a * smoothstep(.5, .38, d) * .22, 1.); }" })); dust.frustumCulled = false; scene.add(dust);
  engrave(); document.fonts.load("700 80px Amiri", "٠١٢٣٤٥٦٧٨٩").then(engrave);

  let tall = false, far = 27; const soft = new THREE.Vector2(), twist = parts.map(() => 0), aim = new THREE.Vector3(), qa = new THREE.Quaternion(), qz = new THREE.Quaternion(); let hit = 0;
  return {
    scene, cam, tap() { hit = 1; },
    size(w, h) { tall = w / h < 0.95; cam.aspect = w / h; cam.updateProjectionMatrix(); const v = Math.tan((cam.fov / 2) * Math.PI / 180); far = tall ? 6.6 / (v * cam.aspect) : 6.35 / v; uPx.value = h / 720; },
    frame({ p, t, dt, pointer, live, still }) {
      const q = ease((p - 0.05) / 0.8), out = ease((p - 0.55) / 0.42), T = still ? 6 : t; uP.value = p; uT.value = T; hit = Math.max(0, hit - dt * 0.8);
      soft.x = damp(soft.x, live ? pointer.x : 0, 3, dt); soft.y = damp(soft.y, live ? pointer.y : 0, 3, dt);
      parts.forEach((x, i) => {
        // inner rings settle first, and each one lands with a small click
        const k = ease((p - 0.06 - (6 - i) * 0.055) / 0.42), click = Math.exp(-((p - 0.5 - (6 - i) * 0.055) ** 2) * 900) * 0.03, open = 1 - k;
        twist[i] = damp(twist[i], soft.x * (i % 2 ? -1.1 : 0.85) + hit * (i % 2 ? 1.4 : -1.4), 2.2 + i * 0.25, dt);
        const lean = (x.r.lean + Math.sin(T * (0.16 + i * 0.021) + i * 1.7) * 0.42 + twist[i]) * open + click;
        x.g.quaternion.copy(qa.setFromAxisAngle(x.axis, lean)).multiply(qz.setFromAxisAngle(Z, x.r.turn * T * (1 - k * 0.72) * 1.3 * (i === 0 ? open : 1) + open * (i + 1) * 1.1 + (i === 0 ? 0 : k * k * 0)));
      });
      const at = Math.atan2(pointer.y * studio.h - 0, pointer.x * studio.w - (tall ? 0 : studio.w * 0.36)), me = ((at / TAU + 1) % 1) * N;
      for (let i = 0; i < N; i++) {
        const a = ((i + 0.5) / N) * TAU, d = Math.abs(((i + 0.5 - me + N * 1.5) % N) - N / 2), want = live && out > 0.5 ? Math.exp(-d * d * 0.12) : 0; glow[i] = damp(glow[i], want, 8, dt);
        const go = ease(out * 1.9 - (i / N) * 0.9), l = 0.12 + len[i] * go + glow[i] * 0.4; Q.setFromAxisAngle(Z, a - Math.PI / 2);
        pin.setMatrixAt(i, M.compose(V.set(Math.cos(a) * 5.97, Math.sin(a) * 5.97, 0), Q, one.set(1, l, 1))); one.set(1, 1, 1).multiplyScalar(1 + glow[i] * 0.5); bead.setMatrixAt(i, M.compose(V.set(Math.cos(a) * (5.97 + l), Math.sin(a) * (5.97 + l), 0), Q, one)); bead.setColorAt(i, mix.copy(plain).lerp(warm, glow[i]).multiplyScalar(1 + glow[i] * 3)); one.set(1, 1, 1);
      }
      pin.instanceMatrix.needsUpdate = bead.instanceMatrix.needsUpdate = true; if (bead.instanceColor) bead.instanceColor.needsUpdate = true;
      scene.environmentRotation.set(0.12 * soft.y, -0.5 + Math.sin(T * 0.13) * 0.5 + soft.x * 0.7 + p * 1.5, 0);
      const d = THREE.MathUtils.lerp(far * 0.96, tall ? far * 1.36 : far * 1.36, q), swing = (1 - q) * 0.42;
      cam.position.set(Math.sin(swing + soft.x * 0.14) * d, Math.sin(0.12 * (1 - q) + soft.y * 0.09) * d, Math.cos(swing) * d); aim.set(0, 0, 0); cam.lookAt(aim);
      if (tall) cam.setViewOffset(studio.w, studio.h, 0, studio.h * 0.19, studio.w, studio.h); else cam.setViewOffset(studio.w, studio.h, -studio.w * THREE.MathUtils.lerp(0.2, 0.18, q), 0, studio.w, studio.h);
      cam.updateMatrixWorld();
      const L = studio.look; L.exposure = 1.05; L.bloom = 0.2; L.ao = 0.9; L.aoSize = 0.9; L.aoTint.setRGB(0, 0, 0); L.focus = d - 1.2 * (1 - q); L.blur = 2.6 * (1 - q) + 0.2; L.vignette = 0.55; L.grain = 0.022;
    },
  };
};
