import * as THREE from "three";
import data from "./letters.json";

/* A photo studio for the three previews: soft boxes, soft shadows, contact shade, depth of field, glow. */

const NOISE = `float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

/** Shadows that are sharp where things touch and soften with distance, like a real studio lamp. */
const basic = /float getShadow\( sampler2D shadowMap[\s\S]*?return mix\( 1\.0, shadow, shadowIntensity \);\s*\}/;
let patched = false;
function softShadows() {
  if (patched) return; patched = true;
  const src = THREE.ShaderChunk.shadowmap_pars_fragment, at = src.lastIndexOf("float getShadow( sampler2D shadowMap"), tail = src.slice(at);
  const next = tail.replace(basic, `float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 q = shadowCoord.xyz / shadowCoord.w; q.z += shadowBias;
      if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.;
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, near = 0., n = 0.;
      for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + .5) / 14.), a = float(i) * 2.39996 + turn; float d = textureLod(shadowMap, q.xy + vec2(cos(a), sin(a)) * r * shadowRadius * .16, 0.).r; if (d < q.z) { near += d; n += 1.; } }
      if (n < .5) return 1.;
      float w = clamp((q.z - near / n) * shadowRadius, .0007, .05), lit = 0.;
      for (int i = 0; i < 24; i++) { float r = sqrt((float(i) + .5) / 24.), a = float(i) * 2.39996 + turn; lit += step(q.z - r * w * .06, textureLod(shadowMap, q.xy + vec2(cos(a), sin(a)) * r * w, 0.).r); }
      return mix(1., lit / 24., shadowIntensity);
    }`);
  if (next === tail) console.warn("soft shadows were not applied");
  THREE.ShaderChunk.shadowmap_pars_fragment = src.slice(0, at) + next;
}

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export const blit = (gl: THREE.WebGLRenderer, m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { quad.material = m; gl.setRenderTarget(to); gl.render(quad, flat); };
export const effect = (uniforms: Record<string, THREE.IUniform>, body: string, extra: Partial<THREE.ShaderMaterialParameters> = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `varying vec2 vUv; ${NOISE} ${body}`, depthTest: false, depthWrite: false, ...extra });

export interface Look { exposure: number; bloom: number; ao: number; aoTint: THREE.Color; aoSize: number; focus: number; blur: number; vignette: number; fade: number; grain: number }

export class Studio {
  gl: THREE.WebGLRenderer; high: boolean; ratio = 1; w = 1; h = 1;
  look: Look = { exposure: 1, bloom: 0.1, ao: 1, aoTint: new THREE.Color(0, 0, 0), aoSize: 0.8, focus: 20, blur: 0, vignette: 0.3, fade: 0, grain: 0.018 };
  private main: THREE.WebGLRenderTarget; private ao: THREE.WebGLRenderTarget; private ao2: THREE.WebGLRenderTarget; private mid: THREE.WebGLRenderTarget; private chain: THREE.WebGLRenderTarget[] = [];
  private aoM: THREE.ShaderMaterial; private aoB: THREE.ShaderMaterial; private dof: THREE.ShaderMaterial; private down: THREE.ShaderMaterial; private up: THREE.ShaderMaterial; private out: THREE.ShaderMaterial;
  private slow = 1 / 60; private n = 0;

  constructor(canvas: HTMLCanvasElement) {
    softShadows();
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false });
    const gl = this.gl, q = new URLSearchParams(location.search).get("q");
    gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.BasicShadowMap;
    this.high = q ? q === "high" : !matchMedia("(pointer: coarse)").matches;
    const rt = (depth = false, samples = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: depth, samples });
    this.main = rt(true, this.high ? 4 : 2); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.ao = rt(); this.ao2 = rt(); this.mid = rt(); for (let i = 0; i < 6; i++) this.chain.push(rt());
    const cam = { uInv: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, d: { value: this.main.depthTexture } };
    const POS = `uniform sampler2D d; uniform mat4 uInv, uProj; vec3 at(vec2 u) { vec4 p = uInv * vec4(vec3(u, texture2D(d, u).r) * 2. - 1., 1.); return p.xyz / p.w; }`;
    this.aoM = effect({ ...cam, px: { value: new THREE.Vector2() }, size: { value: 1 } }, `${POS} uniform vec2 px; uniform float size;
      void main() {
        vec3 p = at(vUv); if (-p.z > 300.) { gl_FragColor = vec4(1.); return; }
        vec3 r = at(vUv + vec2(px.x, 0.)) - p, l = p - at(vUv - vec2(px.x, 0.)), u = at(vUv + vec2(0., px.y)) - p, b = p - at(vUv - vec2(0., px.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
        float turn = ign(gl_FragCoord.xy) * 6.2832, o = 0.; vec2 span = size * vec2(uProj[0][0], uProj[1][1]) * .5 / -p.z;
        for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., a = float(i) * 2.39996 + turn; vec3 v = at(vUv + vec2(cos(a), sin(a)) * k * span) - p; float q = dot(v, v); o += max(0., dot(n, v) / sqrt(q + 1e-4) - .08) * smoothstep(size * size * 1.6, 0., q); }
        gl_FragColor = vec4(vec3(clamp(1. - o / 14. * 2.6, 0., 1.)), 1.);
      }`);
    this.aoB = effect({ t: { value: null }, ...cam, px: { value: new THREE.Vector2() } }, `${POS} uniform sampler2D t; uniform vec2 px;
      void main() { float z = at(vUv).z, s = 0., w = 0.; for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) { vec2 u = vUv + vec2(x, y) * px; float k = 1. / (1. + abs(at(u).z - z) * 6.); s += texture2D(t, u).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.); }`);
    this.dof = effect({ t: { value: null }, a: { value: null }, ...cam, px: { value: new THREE.Vector2() }, focus: { value: 1 }, blur: { value: 0 }, amount: { value: 1 }, tint: { value: new THREE.Color() } }, `${POS} uniform sampler2D t, a; uniform vec2 px; uniform float focus, blur, amount; uniform vec3 tint;
      vec3 c(vec2 u) { float o = mix(1., texture2D(a, u).r, amount); return min(texture2D(t, u).rgb, vec3(30.)) * mix(tint, vec3(1.), o); }
      float coc(vec2 u) { float z = -at(u).z; return clamp(abs(z - focus) / z * blur, 0., 1.); }
      void main() {
        float me = coc(vUv); if (blur < .001) { gl_FragColor = vec4(c(vUv), 1.); return; }
        vec3 s = c(vUv); float w = 1., turn = ign(gl_FragCoord.xy) * 6.2832, z0 = -at(vUv).z;
        for (int i = 0; i < 40; i++) { float r = sqrt((float(i) + .5) / 40.), an = float(i) * 2.39996 + turn; vec2 u = vUv + vec2(cos(an), sin(an)) * r * px * 15.; float k = coc(u); if (-at(u).z > z0) k = min(k, me); k = smoothstep(r - .12, r + .04, k); s += c(u) * k; w += k; }
        gl_FragColor = vec4(s / w, 1.);
      }`);
    this.down = effect({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 g(vec2 o) { vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.)); if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.9, 2.6, l); c /= 1. + l * .06; } return c; }
      void main() { gl_FragColor = vec4((g(vec2(0)) * 4. + g(vec2(1, 1)) + g(vec2(-1, 1)) + g(vec2(1, -1)) + g(vec2(-1, -1)) + (g(vec2(2, 0)) + g(vec2(-2, 0)) + g(vec2(0, 2)) + g(vec2(0, -2))) * .5) / 10., 1.); }`);
    this.up = effect({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px;
      void main() { vec3 c = vec3(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) c += texture2D(t, vUv + vec2(x, y) * px).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * .9, 1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.out = effect({ t: { value: null }, b: { value: null }, e: { value: 1 }, bloom: { value: 0 }, vig: { value: 0 }, fade: { value: 0 }, grain: { value: 0 }, time: { value: 0 } }, `uniform sampler2D t, b; uniform float e, bloom, vig, fade, grain, time;
      // keeps strong product colours true and only rolls off the brightest parts
      vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float n = 1. - .0576 / (p - .52); c *= n / p; float g = 1. - 1. / (.15 * (p - n) + 1.); return mix(c, vec3(n), g); }
      void main() { vec2 q = vUv - .5; float r = dot(q, q); vec3 c = vec3(texture2D(t, vUv - q * r * .004).r, texture2D(t, vUv).g, texture2D(t, vUv + q * r * .004).b) + texture2D(b, vUv).rgb * bloom; c = neutral(c * e * (1. - r * vig * 2.));
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * grain; gl_FragColor = vec4(c * (1. - fade), 1.); }`);
  }
  size(w: number, h: number, ratio = Math.min(devicePixelRatio, this.high ? 1.75 : 1.5)) {
    this.w = w; this.h = h; this.ratio = ratio; this.fit();
  }
  private fit() {
    this.gl.setPixelRatio(this.ratio); this.gl.setSize(this.w, this.h, false);
    const w = Math.max(2, Math.round(this.w * this.ratio)), h = Math.max(2, Math.round(this.h * this.ratio)), hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1);
    this.main.setSize(w, h); this.mid.setSize(w, h); this.ao.setSize(hw, hh); this.ao2.setSize(hw, hh);
    let a = w, b = h; for (const c of this.chain) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); c.setSize(a, b); }
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number) {
    const { gl, look, main } = this, inv = cam.projectionMatrixInverse;
    gl.setRenderTarget(main); gl.clear(); gl.render(scene, cam);
    for (const m of [this.aoM, this.aoB, this.dof]) { m.uniforms.uInv.value.copy(inv); m.uniforms.uProj.value.copy(cam.projectionMatrix); }
    this.aoM.uniforms.px.value.set(1 / this.ao.width, 1 / this.ao.height); this.aoM.uniforms.size.value = look.aoSize; blit(gl, this.aoM, this.ao);
    this.aoB.uniforms.t.value = this.ao.texture; this.aoB.uniforms.px.value.set(1 / this.ao.width, 1 / this.ao.height); blit(gl, this.aoB, this.ao2);
    const d = this.dof.uniforms; d.t.value = main.texture; d.a.value = this.ao2.texture; d.px.value.set(1 / this.h * (this.h / this.w), 1 / this.h).multiplyScalar(this.h / 900); d.focus.value = look.focus; d.blur.value = look.blur; d.amount.value = look.ao; d.tint.value.copy(look.aoTint); blit(gl, this.dof, this.mid);
    let t = this.mid.texture, w = this.mid.width, h = this.mid.height;
    this.chain.forEach((c, i) => { const u = this.down.uniforms; u.t.value = t; u.px.value.set(1 / w, 1 / h); u.first.value = i ? 0 : 1; blit(gl, this.down, c); t = c.texture; w = c.width; h = c.height; });
    gl.autoClear = false;
    for (let i = this.chain.length - 1; i > 0; i--) { this.up.uniforms.t.value = this.chain[i].texture; this.up.uniforms.px.value.set(1 / this.chain[i].width, 1 / this.chain[i].height); blit(gl, this.up, this.chain[i - 1]); }
    gl.autoClear = true;
    const o = this.out.uniforms; o.t.value = this.mid.texture; o.b.value = this.chain[0].texture; o.e.value = look.exposure; o.bloom.value = look.bloom; o.vig.value = look.vignette; o.fade.value = look.fade; o.grain.value = look.grain; o.time.value = time;
    blit(gl, this.out, null);
  }
  /** Trade sharpness for smoothness on slower machines. */
  pace(dt: number) {
    this.slow = this.slow * 0.92 + Math.min(dt, 0.3) * 0.08;
    if (++this.n % 24 === 0 && this.slow > 1 / 42 && this.ratio > 0.55) { this.ratio = Math.max(0.55, this.ratio * (this.slow > 0.06 ? 0.6 : 0.84)); this.fit(); this.slow = 1 / 60; }
  }
}

/** Light boxes around the set: [direction x, y, z, width, height, colour, strength]. */
export type Box = [number, number, number, number, number, number, number];
export function lights(gl: THREE.WebGLRenderer, top: number, bottom: number, strength: number, boxes: Box[], size = 512) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(gl);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(bottom) }, k: { value: strength } }, vertexShader: "varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec3 p; uniform vec3 a, b; uniform float k; void main() { float h = normalize(p).y; gl_FragColor = vec4(mix(b, a, smoothstep(-.35, .55, h)) * k, 1.); }" }));
  s.add(sky);
  for (const [x, y, z, w, h, c, k] of boxes) {
    // brighter in the middle, like cloth over a lamp
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(k) } }, vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 u; uniform vec3 c; void main() { vec2 e = smoothstep(vec2(0.), vec2(.05), u) * smoothstep(vec2(0.), vec2(.05), 1. - u); float d = length(u - .5); gl_FragColor = vec4(c * (1.15 - d * .6), e.x * e.y); }" }));
    m.position.set(x, y, z).normalize().multiplyScalar(18); m.lookAt(0, 0, 0); s.add(m);
  }
  const t = pm.fromScene(s, 0, 0.1, 100, { size }).texture; pm.dispose(); return t;
}

type Cmd = [string, ...number[]];
const FONTS = data as unknown as Record<"round" | "wide", Record<string, { w: number; g: Cmd[][] }>>;
export const NAME = ["Abdulaziz", "Al-Fadhli"];
/** Letter shapes for one word, one list of shapes per letter. Size 1 is one em. */
export function word(font: "round" | "wide", text: string) {
  const { w, g } = FONTS[font][text];
  return {
    width: w,
    letters: g.map((cmds) => {
      const p = new THREE.ShapePath();
      for (const [op, ...a] of cmds) { if (op === "M") p.moveTo(a[0], a[1]); else if (op === "L") p.lineTo(a[0], a[1]); else if (op === "Q") p.quadraticCurveTo(a[0], a[1], a[2], a[3]); else if (op === "C") p.bezierCurveTo(a[0], a[1], a[2], a[3], a[4], a[5]); }
      return p.toShapes();
    }),
    /** The same outline for a 2D canvas, y pointing up. */
    draw(c: Path2D) { for (const cmds of g) for (const [op, ...a] of cmds) { if (op === "M") c.moveTo(a[0], a[1]); else if (op === "L") c.lineTo(a[0], a[1]); else if (op === "Q") c.quadraticCurveTo(a[0], a[1], a[2], a[3]); else if (op === "C") c.bezierCurveTo(a[0], a[1], a[2], a[3], a[4], a[5]); else c.closePath(); } },
  };
}
export const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** One preview. `p` runs from 0 (the opening) to 1 (the reports). */
export interface Idea { frame(o: { p: number; t: number; dt: number; pointer: THREE.Vector2; live: boolean; still: boolean; dry?: boolean }): void; tap?(): void; size(w: number, h: number): void; scene: THREE.Scene; cam: THREE.PerspectiveCamera }
export type MakeIdea = (s: Studio) => Idea;
