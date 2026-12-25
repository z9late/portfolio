import * as THREE from "three";
import { FULL, NOISE, RAKE, TILE, U, flats, heightGLSL, pass } from "./glsl";
import { surface } from "./material";

const target = (n: number, wrap: THREE.Wrapping, mips: boolean) => new THREE.WebGLRenderTarget(n, n, {
  type: THREE.HalfFloatType, depthBuffer: false, wrapS: wrap, wrapT: wrap, generateMipmaps: mips,
  minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, anisotropy: mips ? 8 : 1,
});

export class Terrain {
  mesh: THREE.Mesh;
  private rakes: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private rakeMat: THREE.ShaderMaterial;
  private last = new THREE.Vector2(1e4, 1e4);
  private busy = 0;
  private junk: { dispose(): void }[] = [];

  constructor(gl: THREE.WebGLRenderer, detail: number, steps: number) {
    /* the dunes, worked out once: height, slope in x and z, and how sheltered the spot is */
    const h = target(detail, THREE.RepeatWrapping, true), r = target(1024, THREE.RepeatWrapping, true);
    const bake = new THREE.ShaderMaterial({
      uniforms: { tNoise: U.tNoise, uFlats: { value: flats.map((f) => new THREE.Vector4(f.x, f.z, f.r, f.level)) } }, vertexShader: FULL,
      fragmentShader: `varying vec2 vUv; ${heightGLSL()}
        void main() {
          vec2 p = vUv * ${TILE}.; const float e = .22;
          float h = height(p);
          vec2 g = vec2(height(p + vec2(e, 0)) - height(p - vec2(e, 0)), height(p + vec2(0, e)) - height(p - vec2(0, e))) / (2. * e);
          float m = (height(p + vec2(11, 3)) + height(p + vec2(-11, -3)) + height(p + vec2(3, -11)) + height(p + vec2(-3, 11))) * .25;
          gl_FragColor = vec4(h, g, clamp(.5 + (h - m) * .12, 0., 1.));
        }`,
    });
    pass(gl, bake, h);
    /* wind ripples (height and slope) and a cloudy noise in alpha */
    const ripple = new THREE.ShaderMaterial({
      uniforms: { tNoise: U.tNoise }, vertexShader: FULL,
      fragmentShader: `varying vec2 vUv; ${NOISE}
        float rip(vec2 q) {
          float w = vn(q * 5., 5.) * 1.5 + vn(q * 11. + 9., 11.) * .7 + vn(q * 26. + 50., 26.) * .22;
          float f = fract(q.y * 22. + q.x * 3. + w);
          float s = f < .68 ? f / .68 : (1. - f) / .32;
          return s * s * (3. - 2. * s) * mix(.45, 1., vn(q * 7. + 70., 7.));
        }
        float cloud(vec2 q) { float s = 0., a = .5, k = 4.; for (int i = 0; i < 6; i++) { s += a * vn(q * k + k, k); a *= .5; k *= 2.; } return s; }
        void main() {
          const float e = 1. / 1024.; float h = rip(vUv);
          gl_FragColor = vec4(h, rip(vUv + vec2(e, 0)) - rip(vUv - vec2(e, 0)), rip(vUv + vec2(0, e)) - rip(vUv - vec2(0, e)), cloud(vUv));
        }`,
    });
    pass(gl, ripple, r);
    bake.dispose(); ripple.dispose();
    U.tHeight.value = h.texture; U.tRipple.value = r.texture;

    /* sand raked by the pointer, which the wind slowly fills in again */
    this.rakes = [target(640, THREE.RepeatWrapping, false), target(640, THREE.RepeatWrapping, false)];
    this.rakeMat = new THREE.ShaderMaterial({
      uniforms: { tOld: { value: null }, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uFade: { value: 0 }, uOn: { value: 0 } }, vertexShader: FULL,
      fragmentShader: `varying vec2 vUv; uniform sampler2D tOld; uniform vec2 uA, uB; uniform float uFade, uOn;
        void main() {
          float old = texture2D(tOld, vUv).r * uFade;
          vec2 p = vUv * ${RAKE}., a = p - uA, b = uB - uA; a -= ${RAKE}. * floor(a / ${RAKE}. + .5);
          float len = max(length(b), 1e-4), k = clamp(dot(a, b) / (len * len), 0., 1.); vec2 d = a - b * k;
          float s = (a.x * b.y - a.y * b.x) / len, r = length(d);
          float line = cos(s * 6.2832 / .36) * .075 - .05;
          float w = smoothstep(.95, .8, r) * uOn;
          gl_FragColor = vec4(mix(old, line, w) + .05 * smoothstep(.16, 0., abs(r - .98)) * uOn * (1. - w), 0., 0., 1.);
        }`,
    });
    gl.setRenderTarget(this.rakes[0]); gl.clear(); gl.setRenderTarget(this.rakes[1]); gl.clear();
    U.tRake.value = this.rakes[0].texture;

    /* rings of ever wider squares, locked to the world so crests never shimmer */
    const geo = this.rings(6, detail > 1024 ? 224 : 144);
    const mat = surface({
      rough: 1, wear: 0, dust: 0,
      uniforms: { tRake: U.tRake, uRakeAt: U.uRakeAt },
      head: `uniform sampler2D tRake; uniform vec2 uRakeAt;`,
      vertex: `
        float cellS = position.y;
        vec2 base = floor(cameraPosition.xz / (cellS * 2.)) * cellS * 2.;
        vec2 gp = position.xz * cellS + base;
        vec2 off = abs(gp - cameraPosition.xz) / (cellS * float(HALF));
        float morph = clamp((max(off.x, off.y) - .78) / .16, 0., 1.);
        gp -= fract(position.xz * .5) * 2. * cellS * morph;
        transformed = vec3(gp.x, texture2DLodEXT(tHeight, gp / ${TILE}., 0.).x - .25 * step(max(off.x, off.y), .5) * step(.4, cellS), gp.y);`,
      surface: `
        float far = distance(vW, cameraPosition);
        vec4 T = texture2D(tHeight, vW.xz / ${TILE}.);
        vec2 g = T.yz; float steep = length(g);
        float flatness = smoothstep(.62, .3, steep);
        vec4 r1 = texture2D(tRipple, vW.xz / 6.3), r2 = texture2D(tRipple, (vW.xz * mat2(.94, .34, -.34, .94)) / 27.);
        float near = exp(-far / 26.), mid = exp(-far / 120.);
        g += r1.yz * 2.3 * flatness * near + r2.yz * 1.5 * flatness * mid;
        float patchy = texture2D(tRipple, vW.xz / 190.).a, grain = texture2D(tRipple, vW.xz * 1.9).a;
        vec3 sand = uSand * mix(vec3(.86, .82, .78), vec3(1.12, 1.1, 1.06), smoothstep(.3, .7, patchy));
        sand *= mix(1., .74 + .42 * r1.x, flatness * near) * (1. + (grain - .5) * .5 * near);
        vec2 ro = vW.xz - uRakeAt; float inRake = smoothstep(21., 14., length(ro));
        if (inRake > 0.) {
          const float e = .055; vec2 ru = vW.xz / ${RAKE}.;
          float k0 = texture2D(tRake, ru).r;
          g += vec2(texture2D(tRake, ru + vec2(e, 0) / ${RAKE}.).r - texture2D(tRake, ru - vec2(e, 0) / ${RAKE}.).r, texture2D(tRake, ru + vec2(0, e) / ${RAKE}.).r - texture2D(tRake, ru - vec2(0, e) / ${RAKE}.).r) / (2. * e) * inRake;
          sand *= 1. + clamp(k0 * 2.4, -.3, .2) * inRake;
        }
        vec3 Ns = normalize(vec3(-g.x, 1., -g.y));
        normal = normalize((viewMatrix * vec4(Ns, 0.)).xyz);
        diffuseColor.rgb = sand;
        float shade = 1.;
        if (uSun.y > 0.) {
          float t = .7 + .5 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
          for (int i = 0; i < SHADE; i++) {
            vec3 q = vW + uSun * t; if (q.y > 19.) break;
            float d = q.y - ground(q.xz);
            shade = min(shade, .5 + 11. * d / t); if (shade < 0.) break;
            t += clamp(d * .7, .35 + t * .06, 9.);
          }
          shade = smoothstep(0., 1., shade);
        }
        float hollow = mix(.5, 1., smoothstep(.12, .6, T.w));`,
    });
    const base = mat.onBeforeCompile;
    mat.defines = { ...mat.defines, HALF: this.half, SHADE: steps };
    mat.onBeforeCompile = (s, g) => {
      base.call(mat, s, g);
      s.vertexShader = s.vertexShader.replace(/texture2DLodEXT/g, "textureLod").replace("#include <common>", "#include <common>\nuniform sampler2D tHeight;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= shade;"))
        .replace("float tucked = mix(.4, 1., smoothstep(0., 1.8, above));", "float tucked = hollow;")
        .replace("#include <opaque_fragment>", `
          // light passes through the lip of a crest, and single grains flash
          vec3 toEye = normalize(cameraPosition - vW);
          float back = pow(max(dot(-toEye, uSun), 0.), 5.) * pow(1. - max(dot(Ns, toEye), 0.), 2.);
          outgoingLight += sand * uSunCol * back * shade * .5;
          vec2 gp = vW.xz * 90., gi = floor(gp); float pick = fract(sin(dot(mod(gi, 511.), vec2(12.99, 78.23))) * 43758.5);
          vec3 tilt = normalize(Ns + (vec3(fract(pick * 91.7), .5, fract(pick * 37.3)) - .5) * 1.3);
          outgoingLight += uSunCol * step(.93, pick) * pow(max(dot(reflect(-uSun, tilt), toEye), 0.), 90.) * 2.6 * shade * exp(-far / 11.) * smoothstep(1.5, 4.5, far) * smoothstep(.55, .25, length(gp - gi - .5));
          #include <opaque_fragment>`);
    };
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.junk.push(h, r, ...this.rakes, geo, mat, this.rakeMat);
  }

  private half = 0;
  private rings(levels: number, n: number) {
    this.half = n / 2;
    const pos: number[] = [], idx: number[] = [], H = n / 2;
    for (let l = 0; l < levels; l++) {
      const s = 0.3 * 2 ** l, at = pos.length / 3;
      for (let j = -H; j <= H; j++) for (let i = -H; i <= H; i++) pos.push(i, s, j);
      const hole = l ? H / 2 - 2 : -1; // each ring tucks two squares under the finer one inside it
      for (let j = -H; j < H; j++) for (let i = -H; i < H; i++) {
        if (i >= -hole && i < hole && j >= -hole && j < hole) continue;
        const a = at + (j + H) * (n + 1) + i + H, b = a + 1, c = a + n + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  /** Draw the rake from where the pointer was to where it is now. */
  rake(gl: THREE.WebGLRenderer, p: THREE.Vector3 | null, dt: number) {
    if (p) this.busy = 14; else if ((this.busy -= dt) < 0) return;
    const u = this.rakeMat.uniforms, fresh = p && Math.hypot(p.x - this.last.x, p.z - this.last.y) > 7;
    if (p && fresh) this.last.set(p.x, p.z);
    const moved = p ? Math.hypot(p.x - this.last.x, p.z - this.last.y) : 0;
    u.uOn.value = moved > 0.12 ? 1 : 0;
    u.uFade.value = Math.exp(-dt / 6);
    if (p && moved > 0.12) {
      u.uA.value.copy(this.last); u.uB.value.set(p.x, p.z);
      this.last.set(p.x, p.z);
      U.uRakeAt.value.copy(this.last);
    }
    u.tOld.value = this.rakes[0].texture;
    pass(gl, this.rakeMat, this.rakes[1]);
    this.rakes.reverse();
    U.tRake.value = this.rakes[0].texture;
  }
  dispose() { this.junk.forEach((d) => d.dispose()); }
}
