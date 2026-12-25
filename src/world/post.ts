import * as THREE from "three";
import { FULL, U, pass } from "./glsl";

/** The lens: bloom, shafts of light, film colour, grain. */
export class Lens {
  private scene: THREE.WebGLRenderTarget;
  private chain: THREE.WebGLRenderTarget[] = [];
  private shafts: THREE.WebGLRenderTarget;
  private down: THREE.ShaderMaterial; private up: THREE.ShaderMaterial; private ray: THREE.ShaderMaterial; private out: THREE.ShaderMaterial;
  private spot = new THREE.Vector3();

  constructor(private gl: THREE.WebGLRenderer, samples: number) {
    const rt = (depth: boolean, s = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: depth, samples: s, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.scene = rt(true, samples);
    for (let i = 0; i < 6; i++) this.chain.push(rt(false));
    this.shafts = rt(false);
    const make = (uniforms: Record<string, THREE.IUniform>, fs: string, blend = false) => new THREE.ShaderMaterial({
      uniforms, vertexShader: FULL, fragmentShader: `varying vec2 vUv; ${fs}`, depthTest: false, depthWrite: false,
      ...(blend ? { blending: THREE.AdditiveBlending, transparent: true } : {}),
    });
    this.down = make({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 g(vec2 o) { vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.)); if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.85, 2.4, l); c /= 1. + l * .06; } return c; }
      void main() { gl_FragColor = vec4((g(vec2(0)) * 4. + g(vec2(1, 1)) + g(vec2(-1, 1)) + g(vec2(1, -1)) + g(vec2(-1, -1)) + (g(vec2(2, 0)) + g(vec2(-2, 0)) + g(vec2(0, 2)) + g(vec2(0, -2))) * .5) / 10., 1.); }`);
    this.up = make({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `uniform sampler2D t; uniform vec2 px; uniform float k;
      void main() { vec3 c = vec3(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) c += texture2D(t, vUv + vec2(x, y) * px).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * k, 1.); }`, true);
    this.ray = make({ t: { value: null }, sun: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 sun;
      void main() { vec2 s = (sun - vUv) / 40.; vec2 p = vUv + s * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); vec3 c = vec3(0.); float w = 1.;
        for (int i = 0; i < 36; i++) { c += min(texture2D(t, p).rgb, vec3(3.)) * w; p += s; w *= .955; } gl_FragColor = vec4(c / 36., 1.); }`);
    this.out = make({ t: { value: null }, bloom: { value: null }, shaft: { value: null }, uShaft: { value: 0 }, uExp: { value: 1 }, uTime: U.uTime, uSide: { value: new THREE.Vector2() }, uDim: { value: 0 }, uFade: { value: 0 } }, `
      uniform sampler2D t, bloom, shaft; uniform float uShaft, uExp, uTime, uDim, uFade; uniform vec2 uSide;
      vec3 agx(vec3 c) {
        c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * c;
        c = clamp((log2(max(c, 1e-6)) + 12.47393) / 16.5, 0., 1.);
        vec3 x2 = c * c, x4 = x2 * x2;
        c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
        float l = dot(c, vec3(.2126, .7152, .0722));
        c = pow(max(c, 0.), vec3(1.34)) * 1.07; c = l + (c - l) * 1.27;
        c = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * c;
        return clamp(c, 0., 1.);
      }
      void main() {
        vec2 q = vUv - .5; float r = dot(q, q);
        vec3 c = vec3(texture2D(t, vUv - q * r * .006).r, texture2D(t, vUv).g, texture2D(t, vUv + q * r * .006).b);
        c += texture2D(bloom, vUv).rgb * .16 + texture2D(shaft, vUv).rgb * uShaft;
        c *= uExp * 1.12 * (1. - r * .55);
        // the side that carries the words is held back a little
        float side = mix(smoothstep(.62, .0, vUv.x), smoothstep(.6, .0, vUv.y), uSide.y);
        c *= 1. - uSide.x * side;
        c *= 1. - uDim;
        c = agx(c);
        float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453);
        c += (g - .5) * .022;
        gl_FragColor = vec4(c * (1. - uFade), 1.);
      }`);
  }
  size(w: number, h: number) {
    this.scene.setSize(w, h);
    let a = w, b = h;
    for (const c of this.chain) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); c.setSize(a, b); }
    this.shafts.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2));
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, exposure: number, side: number, below: boolean, dim: number, fade: number) {
    const { gl, chain } = this;
    gl.setRenderTarget(this.scene);
    gl.clear();
    gl.render(scene, cam);
    let src = this.scene.texture, w = this.scene.width, h = this.scene.height;
    chain.forEach((c, i) => {
      this.down.uniforms.t.value = src; this.down.uniforms.px.value.set(1 / w, 1 / h); this.down.uniforms.first.value = i ? 0 : 1;
      pass(gl, this.down, c); src = c.texture; w = c.width; h = c.height;
    });
    const auto = gl.autoClear; gl.autoClear = false;
    // shafts are taken from the still-sharp bright parts, before the glow is added back
    this.spot.copy(U.uSun.value).multiplyScalar(500).add(cam.position).project(cam);
    const facing = U.uSun.value.dot(cam.getWorldDirection(new THREE.Vector3()));
    const seen = Math.max(0, facing - 0.25) * Math.max(0, 1 - Math.max(0, Math.hypot(this.spot.x, this.spot.y) - 0.9) / 0.9) * (1 - Math.min(1, U.uNight.value * 2));
    if (seen > 0.01) { this.ray.uniforms.t.value = chain[1].texture; this.ray.uniforms.sun.value.set(this.spot.x / 2 + 0.5, this.spot.y / 2 + 0.5); pass(gl, this.ray, this.shafts); }
    for (let i = chain.length - 1; i > 0; i--) {
      this.up.uniforms.t.value = chain[i].texture; this.up.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); this.up.uniforms.k.value = 0.9;
      pass(gl, this.up, chain[i - 1]);
    }
    gl.autoClear = auto;
    const u = this.out.uniforms;
    u.t.value = this.scene.texture; u.bloom.value = chain[0].texture; u.shaft.value = this.shafts.texture;
    u.uShaft.value = seen * 0.5; u.uExp.value = exposure; u.uSide.value.set(side, below ? 1 : 0); u.uDim.value = dim; u.uFade.value = fade;
    pass(gl, this.out, null);
  }
  dispose() { [this.scene, this.shafts, ...this.chain, this.down, this.up, this.ray, this.out].forEach((d) => d.dispose()); }
}
