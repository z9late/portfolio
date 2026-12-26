import * as THREE from "three";
import { rng } from "../world/random";
import { NAME, blit, damp, ease, effect, word, type MakeIdea } from "./studio";

/* Idea 3. 122 hanging pieces of coloured glass. Each one is cut and tilted at random, but from exactly one place
   the lamp throws all their shadows together into a picture on the wall. The shadows are really projected. */
const N = 122, PW = 14.4, PH = 6.6;
type V2 = [number, number];

/** Cut the picture into N straight-edged cells. */
function cells() {
  const r = rng(5), pts: V2[] = []; const cols = 16, rows = 8;
  for (let i = 0; i < cols * rows && pts.length < N; i++) { const y = Math.floor(i / cols), x = i % cols; if ((x === 0 && y % 7 === 0) || (x === 15 && (y === 0 || y === 7)) || (x === 8 && (y === 0 || y === 7))) continue; pts.push([((x + 0.5 + (r() - 0.5) * 0.85) / cols - 0.5) * PW, ((y + 0.5 + (r() - 0.5) * 0.85) / rows - 0.5) * PH]); }
  return pts.map((p, i) => {
    let poly: V2[] = [[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [PW / 2, PH / 2], [-PW / 2, PH / 2]];
    pts.forEach((q, j) => {
      if (i === j) return; const nx = q[0] - p[0], ny = q[1] - p[1], d = (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2, side = (v: V2) => v[0] * nx + v[1] * ny - d, out: V2[] = [];
      poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], sa = side(a), sb = side(b); if (sa <= 0) out.push(a); if (sa * sb < 0) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); poly = out;
    });
    const cx = poly.reduce((s, v) => s + v[0], 0) / poly.length, cy = poly.reduce((s, v) => s + v[1], 0) / poly.length;
    // a hair of white light between neighbours
    return { c: [cx, cy] as V2, poly: poly.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy), k = 1 - 0.022 / l; return [cx + (x - cx) * k, cy + (y - cy) * k] as V2; }) };
  });
}

export const glass: MakeIdea = (studio) => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 200), gl = studio.gl; scene.background = new THREE.Color(0xdfe2e6);
  const list = cells(), centre = new THREE.Vector3(), home = new THREE.Vector3(), lamp = new THREE.Vector3(-60, 30, 13);

  /* the two pictures, drawn as masks: red is the name, green is the page */
  const c = document.createElement("canvas"); c.width = 2048; c.height = Math.round((2048 * PH) / PW); const g = c.getContext("2d")!, k = c.width / PW, tPic = new THREE.CanvasTexture(c); tPic.anisotropy = 8;
  const paint = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "lighter"; g.fillStyle = g.strokeStyle = "#f00";
    const s = (PW - 0.5) / word("wide", NAME[0]).width; NAME.forEach((t, i) => { const p = new Path2D(); word("wide", t).draw(p); g.setTransform(s * k, 0, 0, -s * k, 0.25 * k, (0.2 + s * 0.74 + i * s * 0.98) * k); g.fill(p); });
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = g.strokeStyle = "#0f0"; const box = (x: number, y: number, w: number, h: number) => { g.beginPath(); g.roundRect(x, y, w, h, 0.09); g.fill(); };
    g.font = "800 2.5px 'Mona Sans Variable'"; g.fillText("122", 0.2, 2.15); box(0.35, 2.75, 3.9, 0.24); box(0.35, 3.2, 2.6, 0.24);
    [3, 4.4, 3.6, 5.2, 4.1, 6].forEach((v, i) => box(5.2 + i * 0.78, 6.3 - v, 0.55, v)); g.lineWidth = 0.62; g.beginPath(); g.arc(12.2, 1.95, 1.4, -Math.PI / 2, Math.PI * 0.95); g.stroke(); g.globalAlpha = 0.35; g.beginPath(); g.arc(12.2, 1.95, 1.4, Math.PI * 1.02, Math.PI * 1.45); g.stroke(); g.globalAlpha = 1;
    [3.4, 2.6, 3.8, 1.9].forEach((v, i) => box(10.3, 4.25 + i * 0.56, v, 0.34)); g.lineWidth = 0.26; g.lineJoin = g.lineCap = "round"; g.beginPath(); [[0.5, 6], [1.2, 5.2], [1.9, 5.5], [2.7, 4.5], [3.4, 4.8], [4.2, 3.9]].forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); tPic.needsUpdate = true;
  }; paint(); document.fonts.load("800 40px 'Mona Sans Variable'", "122").then(paint);

  /* cut the glass: every corner lies on the line from the lamp's home to its place in the picture */
  const uni = { uHome: { value: home }, uLamp: { value: lamp }, uC: { value: centre }, uM: { value: 0 }, uPic: { value: 0 }, tPic: { value: tPic }, tShade: { value: null as THREE.Texture | null }, uT: { value: 0 }, uHalf: { value: new THREE.Vector2(20, 12) } };
  const TINT = /* glsl */ `uniform vec3 uHome, uC; uniform float uPic; uniform sampler2D tPic; varying vec3 vP, vHue; varying float vRim;
    vec3 tint(out float ink) { vec3 w = uHome + (vP - uHome) * uHome.z / (uHome.z - vP.z); vec2 u = (w.xy - uC.xy) / vec2(${PW.toFixed(2)}, ${PH.toFixed(2)}) + .5; vec2 m = texture2D(tPic, u).rg; ink = mix(m.r, m.g, uPic); return mix(mix(vec3(1.), vHue, .07) * .95, vHue, ink); }`;
  const VERT = (body: string) => /* glsl */ `attribute vec3 posB, norB, hue; attribute float rim, seed; uniform float uM; uniform vec3 uHome, uC, uLamp; uniform vec2 uHalf; varying vec3 vP, vHue, vN; varying float vRim;
    void main() { float m = clamp(uM * 1.6 - seed * .6, 0., 1.); m = m * m * (3. - 2. * m); vP = mix(position, posB, m); vN = normalize(mix(normal, norB, m)); vHue = hue; vRim = rim; ${body} }`;
  const faces = new THREE.BufferGeometry(), solid = new THREE.BufferGeometry(), wires = new THREE.BufferGeometry();
  const palette = [[0.86, 0.045, 0.01], [0.9, 0.16, 0.0], [0.78, 0.0, 0.16], [0.33, 0.01, 0.58], [0.02, 0.06, 0.78], [0.0, 0.2, 0.62], [0.0, 0.3, 0.26]];
  const cut = (tall: boolean) => {
    centre.set(tall ? 0 : 4.9, tall ? -1.2 : -1.75, 0); home.set(tall ? -5 : -10.5, tall ? 15.5 : 12.6, 13);
    const r = rng(tall ? 9 : 21), F: Record<string, number[]> = { p: [], q: [], n: [], m: [], h: [], r: [], s: [] }, S: typeof F = { p: [], q: [], n: [], m: [], h: [], r: [], s: [] }, W: number[] = [];
    const put = (o: typeof F, a: THREE.Vector3, b: THREE.Vector3, na: THREE.Vector3, nb: THREE.Vector3, hue: number[], rim: number, seed: number) => { o.p.push(a.x, a.y, a.z); o.q.push(b.x, b.y, b.z); o.n.push(na.x, na.y, na.z); o.m.push(nb.x, nb.y, nb.z); o.h.push(...hue); o.r.push(rim); o.s.push(seed); };
    list.forEach(({ c: [cx, cy], poly }) => {
      const u = Math.min(0.999, Math.max(0, cx / PW + 0.5 + (r() - 0.5) * 0.2)) * (palette.length - 1), i = Math.floor(u), hue = palette[i].map((v, j) => v + (palette[i + 1][j] - v) * (u - i)), seed = r();
      const set = [0, 1].map(() => {
        const s = 0.27 + r() * 0.29, on = new THREE.Vector3(cx, cy, 0).add(centre), n = home.clone().sub(on).normalize().multiplyScalar(0.62).add(new THREE.Vector3((r() - 0.5) * 0.9, (r() - 0.5) * 0.9, 0.6)).normalize(), mid = on.lerp(home, s);
        const lay = ([x, y]: V2) => { const w = new THREE.Vector3(x, y, 0).add(centre), d = home.clone().sub(w), t = mid.clone().sub(w).dot(n) / d.dot(n); return w.addScaledVector(d, t); };
        return { n, mid, v: poly.map(lay), back: n.clone().multiplyScalar(-0.055) };
      }), [A, B] = set, L = poly.length;
      for (let j = 0; j < L; j++) {
        const e = (j + 1) % L; put(F, A.mid, B.mid, A.n, B.n, hue, 1, seed); put(F, A.v[j], B.v[j], A.n, B.n, hue, 0, seed); put(F, A.v[e], B.v[e], A.n, B.n, hue, 0, seed);
        // the polished edge of the plate
        const na = A.v[e].clone().sub(A.v[j]).cross(A.n).normalize(), nb = B.v[e].clone().sub(B.v[j]).cross(B.n).normalize(), a0 = A.v[j], a1 = A.v[e], a2 = a1.clone().add(A.back), a3 = a0.clone().add(A.back), b0 = B.v[j], b1 = B.v[e], b2 = b1.clone().add(B.back), b3 = b0.clone().add(B.back);
        for (const [x, y] of [[a0, b0], [a1, b1], [a2, b2], [a0, b0], [a2, b2], [a3, b3]]) put(S, x, y, na, nb, hue, 0, seed);
      }
      const hi = A.v.reduce((a, b) => (b.y > a.y ? b : a)); W.push(hi.x, hi.y, hi.z, hi.x, 40, hi.z);
    });
    for (const [geo, o] of [[faces, F], [solid, S]] as const) { const at = (n: string, a: number[], s: number) => geo.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); at("position", o.p, 3); at("posB", o.q, 3); at("normal", o.n, 3); at("norB", o.m, 3); at("hue", o.h, 3); at("rim", o.r, 1); at("seed", o.s, 1); }
    wires.setAttribute("position", new THREE.Float32BufferAttribute(W, 3));
  };

  /* shadows: the same glass, flattened on to the wall from the lamp */
  const res = studio.high ? 2560 : 1600, shade = new THREE.WebGLRenderTarget(res, Math.round(res * 0.6), { type: THREE.HalfFloatType, depthBuffer: false, samples: 4 }), soft = shade.clone(), shadeScene = new THREE.Scene(), any = new THREE.Camera(); soft.samples = 0; soft.texture.generateMipmaps = true; soft.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const cast = new THREE.Mesh(faces, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, uniforms: uni,
    vertexShader: VERT("vec3 w = uLamp + (vP - uLamp) * uLamp.z / (uLamp.z - vP.z); gl_Position = vec4((w.xy - uC.xy * .8) / uHalf, 0., 1.);"),
    fragmentShader: `${TINT} void main() { float ink; vec3 t = tint(ink); t *= mix(.66, 1., smoothstep(0., .05, vRim)); t *= 1. + .3 * smoothstep(.16, .05, vRim) * smoothstep(.02, .06, vRim); gl_FragColor = vec4(t, 1.); }` })); cast.frustumCulled = false; shadeScene.add(cast);
  const blur = effect({ t: { value: shade.texture }, px: { value: new THREE.Vector2(1 / shade.width, 1 / shade.height) }, off: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px, off; vec3 b(vec2 u) { vec3 s = vec3(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) s += texture2D(t, u + vec2(x, y) * px * .8).rgb * float((2 - abs(x)) * (2 - abs(y))); return s / 16.; }
    // glass bends red and blue by different amounts
    void main() { vec2 o = off + vec2(.0009, -.0007); gl_FragColor = vec4(b(vUv - o).r, b(vUv).g, b(vUv + o).b, 1.); }`);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: "varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 vW; uniform sampler2D tShade; uniform vec2 uHalf; uniform vec3 uC, uLamp, uHome;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() { vec2 u = (vW.xy - uC.xy * .8) / uHalf * .5 + .5; vec3 s = u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1. ? texture2D(tShade, u).rgb : vec3(1.);
        vec3 wide = textureLod(tShade, clamp(u, .02, .98), 5.5).rgb; vec3 to = uLamp - vW; float d = length(to), l = .52 + .62 * smoothstep(34., 12., d);
        float plaster = (n(vW.xy * 1.3) - .5) * .03 + (n(vW.xy * 9.) - .5) * .03 + (h(floor(vW.xy * 90.)) - .5) * .018;
        vec3 sun = vec3(1., .965, .915) * l * .98 * s, air = vec3(.1, .112, .13) * mix(vec3(1.), wide, .8); gl_FragColor = vec4((sun + air) * (.86 + plaster), 1.); }` })); wall.renderOrder = -2; scene.add(wall);

  /* the glass itself: first it colours what is behind it, then it shines */
  const see = "gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);";
  const stain = new THREE.Mesh(faces, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, uniforms: uni, vertexShader: VERT(see), fragmentShader: `${TINT} varying vec3 vN; void main() { float ink; vec3 t = tint(ink); vec3 v = normalize(cameraPosition - vP); float c = abs(dot(v, normalize(vN))); t = mix(t, mix(vec3(.93, .955, .95), vHue, .24), .55 * (1. - ink)); gl_FragColor = vec4(pow(t, vec3(.8 / max(c, .35))) , 1.); }` }));
  const shine = new THREE.Mesh(faces, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, uniforms: uni, vertexShader: VERT(see), fragmentShader: `${TINT} varying vec3 vN; uniform vec3 uLamp; float box(vec2 p, vec2 c, vec2 s) { vec2 q = abs(p - c) - s; return smoothstep(.12, -.12, max(q.x, q.y)); }
      void main() { float ink; vec3 t = tint(ink), v = normalize(vP - cameraPosition), n = normalize(vN); n *= -sign(dot(n, v)); vec3 r = reflect(v, n); float f = .05 + .95 * pow(1. - abs(dot(v, n)), 5.); vec2 q = r.xy / max(r.z, .15);
        vec3 l = vec3(.5) + vec3(1., .98, .94) * 7. * box(q, vec2(-1.1, .9), vec2(.75, .5)) + vec3(.9, .96, 1.) * 4. * box(q, vec2(1.5, .2), vec2(.22, 1.6)); vec3 hv = normalize(normalize(uLamp - vP) - v); l += 160. * pow(max(dot(n, hv), 0.), 1400.) * vec3(1., .96, .9);
        gl_FragColor = vec4(l * f + vHue * ink * .06, 1.); }` }));
  const edge = new THREE.Mesh(solid, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, uniforms: uni, vertexShader: VERT(see), fragmentShader: `${TINT} varying vec3 vN; uniform vec3 uLamp; void main() { float ink; vec3 t = tint(ink); float l = max(dot(normalize(vN), normalize(uLamp - vP)), 0.); vec3 c = mix(vec3(.42, .66, .62), vHue * 1.15 + .04, .35 + .65 * ink); gl_FragColor = vec4(c * (.45 + 1.1 * l) + vec3(1.) * pow(l, 9.) * .9, .9); }` }));
  const wire = new THREE.LineSegments(wires, new THREE.LineBasicMaterial({ color: 0x3a4148, transparent: true, opacity: 0.2, depthWrite: false }));
  [wire, stain, edge, shine].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = i; scene.add(m); });

  let tall: boolean | null = null, far = 26; const move = new THREE.Vector2(), sway = new THREE.Vector2(), want = new THREE.Vector3(), aim = new THREE.Vector3(); let age = 0;
  return {
    scene, cam,
    size(w, h) { const now = w / h < 0.95; if (now !== tall) { tall = now; cut(now); uni.uHalf.value.set(now ? 11 : 16, now ? 11 * 0.6 : 16 * 0.6); lamp.set(home.x - 26, home.y + 9, home.z); } cam.aspect = w / h; const v = Math.tan((cam.fov / 2) * Math.PI / 180); far = now ? (PW + 1) / 2 / (v * cam.aspect) : Math.max(25.4 / 2 / (v * cam.aspect), 13.4 / 2 / v); cam.updateProjectionMatrix(); },
    frame({ p, t, dt, pointer, live, still, dry }) {
      age += dt; const q = ease((p - 0.1) / 0.75); uni.uM.value = q; uni.uPic.value = ease((q - 0.42) / 0.16);
      // near the middle of the screen the lamp stays home, further out it wanders
      const l = pointer.length(), k = live && !still ? Math.max(0, l - 0.42) / Math.max(l, 0.01) : 0; move.x = damp(move.x, pointer.x * k, 3.2, dt); move.y = damp(move.y, pointer.y * k, 3.2, dt); sway.x = damp(sway.x, live ? pointer.x : 0, 2.5, dt); sway.y = damp(sway.y, live ? pointer.y : 0, 2.5, dt);
      const away = Math.sin(Math.PI * q), idle = still ? 0 : 1; want.set(home.x + move.x * (move.x > 0 && !tall ? 4 : 11) + away * 13 + Math.sin(t * 0.4) * 0.12 * idle, home.y + move.y * 7 + away * 4 + Math.cos(t * 0.31) * 0.1 * idle, home.z + away * 3);
      const come = still ? 99 : age < 0.6 ? 0 : 1.7; lamp.lerp(want, 1 - Math.exp(-dt * (age > 5 ? 9 : come)));
      if (!dry) { const old = gl.getClearColor(new THREE.Color()), al = gl.getClearAlpha(); gl.setClearColor(0xffffff, 1); gl.setRenderTarget(shade); gl.clear(); gl.render(shadeScene, any); blur.uniforms.off.value.set((lamp.x - home.x) * 0.00022, (lamp.y - home.y) * 0.00022); blit(gl, blur, soft); gl.setClearColor(old, al); uni.tShade.value = soft.texture; }
      aim.set(tall ? 0 : 1.2, tall ? -1.6 : 0.35, 0); cam.position.set(aim.x + sway.x * 1.9 + (1 - Math.min(1, age / 5)) ** 2 * (still ? 0 : 5), aim.y + 0.6 + sway.y * 1.1, far); cam.lookAt(aim); cam.updateMatrixWorld();
      const L = studio.look; L.exposure = 1; L.bloom = 0.05; L.ao = 0; L.blur = 0; L.vignette = 0.16; L.grain = 0.012;
    },
  };
};
