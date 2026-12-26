import * as THREE from "three";
import { rng } from "../world/random";
import { NAME, damp, ease, lights, word, type MakeIdea } from "./studio";

/* Idea 1. The name is a sculpture on a table, and 122 steel balls (one for each report) roll around it.
   Scroll, and the letters sink, the colour floods over and the balls line up as a chart. */
const N = 122, R = 0.42, TOP = 1.3, S = 4.74, AREA = [34, 20], GRID = [1020, 600];
const BARS = [5, 7, 9, 6, 11, 13, 10, 8, 12, 14, 9, 11, 7];

/** Distance to the letters, in metres, negative inside them. */
function distance(lines: { x: number; z: number; text: string }[]) {
  const [W, H] = GRID, k = W / AREA[0], c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  for (const l of lines) { const p = new Path2D(); word("round", l.text).draw(p); g.setTransform(S * k, 0, 0, -S * k, W / 2 + l.x * k, H / 2 + l.z * k); g.fill(p); }
  const px = g.getImageData(0, 0, W, H).data, inf = 1e9;
  const edt = (on: (i: number) => boolean) => {
    const f = new Float64Array(W * H); for (let i = 0; i < f.length; i++) f[i] = on(i) ? 0 : inf;
    const n = Math.max(W, H), v = new Int32Array(n), z = new Float64Array(n + 1), row = new Float64Array(n);
    const line = (at: number, step: number, len: number) => {
      for (let q = 0; q < len; q++) row[q] = f[at + q * step];
      let m = 0; v[0] = 0; z[0] = -inf; z[1] = inf;
      for (let q = 1; q < len; q++) { let s; do { const r = v[m]; s = (row[q] + q * q - row[r] - r * r) / (2 * q - 2 * r); } while (s <= z[m] && --m > -1); m++; v[m] = q; z[m] = s; z[m + 1] = inf; }
      for (let q = 0, j = 0; q < len; q++) { while (z[j + 1] < q) j++; f[at + q * step] = (q - v[j]) ** 2 + row[v[j]]; }
    };
    for (let x = 0; x < W; x++) line(x, W, H);
    for (let y = 0; y < H; y++) line(y * W, 1, W);
    return f;
  };
  const inside = (i: number) => px[i * 4 + 3] > 127, a = edt(inside), b = edt((i) => !inside(i)), out = new Float32Array(W * H);
  for (let i = 0; i < out.length; i++) out[i] = (Math.sqrt(a[i]) - Math.sqrt(b[i])) / k;
  return out;
}

const FIELD = /* glsl */ `
  uniform sampler2D tDist; uniform float uRise, uWave, uBars; uniform vec2 uFrom; uniform vec3 uA, uB;
  float dist(vec2 p) { return texture2D(tDist, p / vec2(${AREA[0].toFixed(1)}, ${AREA[1].toFixed(1)}) + .5).r; }
  float flood(vec2 p) { float d = length(p - uFrom) + sin(atan(p.y - uFrom.y, p.x - uFrom.x) * 5.) * .35; return smoothstep(.05, -.05, d - uWave); }
  vec3 paint(vec2 p) { return mix(uA, uB, flood(p)); }`;
const bars = (n: number) => `float lane(vec2 p, out float cx) { float i = clamp(floor((p.x - uX) / 1.17 + 6.5), 0., 12.); cx = uX + (i - 6.) * 1.17; float h = uLen[int(i)]; vec2 q = vec2(p.x - cx, p.y - (uZ - h * .5)); q.y = abs(q.y) - h * .5; q.y = max(q.y, 0.); return length(q) - ${n.toFixed(2)}; }`;

export const balls: MakeIdea = (studio) => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 200), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  scene.background = new THREE.Color(0x120302);
  const w0 = word("round", NAME[0]).width * S, line = 4.55, top = -(0.72 * S + line) / 2;
  const lines = NAME.map((text, i) => ({ text, x: -w0 / 2, z: top + 0.72 * S + i * line }));
  const field = distance(lines), half = new Uint16Array(field.length); for (let i = 0; i < field.length; i++) half[i] = THREE.DataUtils.toHalfFloat(field[i]);
  const tDist = new THREE.DataTexture(half, GRID[0], GRID[1], THREE.RedFormat, THREE.HalfFloatType); tDist.minFilter = tDist.magFilter = THREE.LinearFilter; tDist.needsUpdate = true;
  const at = (x: number, z: number) => { const i = Math.round((x / AREA[0] + 0.5) * GRID[0] - 0.5), j = Math.round((z / AREA[1] + 0.5) * GRID[1] - 0.5); return i < 1 || j < 1 || i > GRID[0] - 2 || j > GRID[1] - 2 ? 3 : field[j * GRID[0] + i]; };
  const sun = new THREE.Vector3(-0.62, 0.92, -0.5).normalize();
  const U = { tDist: { value: tDist }, uRise: { value: 1 }, uWave: { value: -1 }, uBars: { value: 0 }, uFrom: { value: new THREE.Vector2() }, uA: { value: new THREE.Color(0xe2240f) }, uB: { value: new THREE.Color(0x1238d6) }, uSun: { value: sun }, uX: { value: 5.6 }, uZ: { value: 5 }, uLen: { value: BARS.map((b) => (b - 1) * 0.86) } };

  const skin = (floor: boolean) => {
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: floor ? 0.46 : 0.34, clearcoat: floor ? 0.12 : 0.6, clearcoatRoughness: 0.22, specularIntensity: floor ? 0.28 : 0.5 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uX, uZ, uLen[13]; ${FIELD} ${bars(0.5)}`)
        .replace("#include <color_fragment>", `diffuseColor.rgb = paint(vW.xz); float shade = 1.;
          ${floor ? `float dd = dist(vW.xz); shade *= mix(1., smoothstep(-.1, 1.5, dd) * .4 + .6, uRise); float cx, lane0 = lane(vW.xz, cx), inLane = smoothstep(.03, -.03, lane0) * uBars; shade *= 1. - inLane * .38; shade *= 1. + smoothstep(.09, .0, abs(lane0 - .05)) * uBars * .22;` : `shade *= mix(.62, 1., smoothstep(-.1, ${TOP.toFixed(2)}, vW.y));`} diffuseColor.rgb *= shade;`)
        .replace("#include <normal_fragment_maps>", floor ? `#include <normal_fragment_maps>
          if (inLane > .01) { vec3 g = normalize(vec3(-(vW.x - cx) * 1.5 * inLane, 1., 0.)); normal = normalize((viewMatrix * vec4(g, 0.)).xyz); }` : "#include <normal_fragment_maps>")
        // light that has bounced off the set carries its colour
        .replace("#include <opaque_fragment>", `outgoingLight += diffuseColor.rgb * diffuseColor.rgb * .22; #include <opaque_fragment>`.replace("; #", ";\n#"));
    };
    m.customProgramCacheKey = () => (floor ? "floor" : "letter"); return m;
  };
  const table = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), skin(true)); table.receiveShadow = true; scene.add(table);
  const letters = new THREE.Group(), lm = skin(false); scene.add(letters);
  for (const l of lines) for (const shapes of word("round", l.text).letters) {
    const b = 0.1 / S, g = new THREE.ExtrudeGeometry(shapes, { depth: (TOP - 0.1) / S, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 5, curveSegments: 14 });
    g.scale(S, S, S).rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, lm); m.position.set(l.x, -0.02, l.z); m.castShadow = m.receiveShadow = true; letters.add(m);
  }
  /* a ledge in front keeps the balls off the words */
  const edge = 5.75, r0 = 0.32, side = new THREE.Shape(); side.moveTo(-0.5, 0); side.lineTo(0, 0).lineTo(0, TOP - r0).quadraticCurveTo(0, TOP, r0, TOP).lineTo(40, TOP).lineTo(40, -0.5).lineTo(-0.5, -0.5);
  const lg = new THREE.ExtrudeGeometry(side, { depth: 120, bevelEnabled: false, curveSegments: 10 }); lg.rotateY(-Math.PI / 2).translate(60, 0, edge); const ledge = new THREE.Mesh(lg, lm.clone()); ledge.material.clearcoat = 0; ledge.material.specularIntensity = 0.2; ledge.material.onBeforeCompile = lm.onBeforeCompile; ledge.material.customProgramCacheKey = lm.customProgramCacheKey; ledge.castShadow = ledge.receiveShadow = true; scene.add(ledge);
  scene.environment = lights(studio.gl, 0x9a9a9a, 0x202020, 0.5, [[-0.6, 1, -0.5, 14, 9, 0xfff2e4, 5], [1.2, 0.5, 0.3, 4, 20, 0xdfe9ff, 3], [0, 0.35, -1, 26, 3, 0xffffff, 2]], 256); scene.environmentIntensity = 0.42;
  const key = new THREE.DirectionalLight(0xfff1e2, 3.5); key.position.copy(sun).multiplyScalar(30); key.castShadow = true; key.shadow.mapSize.setScalar(studio.high ? 2048 : 1024); key.shadow.radius = 0.32; key.shadow.bias = -0.0012; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -19, right: 19, top: 14, bottom: -14, near: 8, far: 52 }); scene.add(key, key.target, new THREE.HemisphereLight(0xffffff, 0xffffff, 0.2));

  /* the balls: each one mirrors the table, the letters, its neighbours and the lamps */
  const near = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), near2 = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), geo = new THREE.SphereGeometry(R, 48, 32); geo.setAttribute("aN", near); geo.setAttribute("aM", near2);
  const steel = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: "attribute vec4 aN, aM; varying vec3 vP, vC; varying vec4 vN, vM; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vC = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; vN = aN; vM = aM; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec3 vP, vC; varying vec4 vN, vM; uniform vec3 uSun; ${FIELD}
      float box(vec2 p, vec2 c, vec2 s, float e) { vec2 q = abs(p - c) - s; return smoothstep(e, -e, max(q.x, q.y)); }
      vec3 sky(vec3 d) { float y = max(d.y, .02); vec2 p = d.xz / y; vec3 c = mix(vec3(.03), vec3(.2, .205, .215), smoothstep(.1, .95, d.y));
        c += vec3(.95, .97, 1.) * (.55 + .5 * p.y) * box(p, vec2(.15, .62), vec2(.95, .5), .02);
        c += paint(vC.xz) * .22 * pow(1. - y, 4.);
        c += vec3(1., .95, .88) * 5.2 * box(p, vec2(-.95, -.75), vec2(.62, .42), .04) + vec3(.86, .93, 1.) * 1.5 * box(p, vec2(1.9, .3), vec2(.3, 1.9), .06) + vec3(1.) * .8 * box(p, vec2(-.2, 2.7), vec2(2.4, .3), .08);
        return c + vec3(1., .95, .9) * 26. * smoothstep(.9975, .9992, dot(d, uSun)); }
      float hole(vec2 p, vec2 c) { float q = dot(p - c, p - c) / ${(R * R).toFixed(4)}; return 1. - .82 / (1. + q * q * .9); }
      vec3 ground(vec3 o, vec3 d) {
        float h = ${TOP.toFixed(2)} * uRise, t0 = max(0., (o.y - h) / -d.y), t1 = o.y / -d.y; vec3 col = vec3(0.); float hit = 0.;
        if (uRise > .04) { float a = t0; for (int i = 0; i < 18; i++) { float t = mix(t0, min(t1, t0 + 7.), (float(i) + .5) / 18.); vec3 q = o + d * t; if (dist(q.xz) < 0.) { for (int j = 0; j < 4; j++) { float m = (a + t) * .5; if (dist((o + d * m).xz) < 0.) t = m; else a = m; } q = o + d * t;
            vec2 e = vec2(.06, 0.); vec2 g = normalize(vec2(dist(q.xz + e) - dist(q.xz - e), dist(q.xz + e.yx) - dist(q.xz - e.yx)) + 1e-4); bool up = t - t0 < .06 && o.y > h; float l = up ? uSun.y : max(dot(g, uSun.xz), 0.) * .9; col = paint(q.xz) * (.32 + 1.15 * l) * (up ? 1. : mix(.5, 1., q.y / h)); hit = 1.; break; } a = t; } }
        if (hit < .5) { vec3 q = o + d * t1; vec2 s = uSun.xz / uSun.y; float sh = 1.; for (int i = 1; i < 5; i++) if (dist(q.xz + s * h * float(i) * .24) < 0.) sh = 0.;
          float o1 = hole(q.xz, vC.xz) * hole(q.xz, vN.xy) * hole(q.xz, vN.zw) * hole(q.xz, vM.xy); col = paint(q.xz) * (.34 + 1.05 * mix(1., sh, uRise)) * o1 * mix(1., smoothstep(-.1, 1.2, dist(q.xz)) * .4 + .6, uRise);
          col = mix(col, paint(q.xz) * .8, smoothstep(14., 50., t1)); }
        return col; }
      vec3 look(vec3 o, vec3 d) { return d.y < -.004 ? ground(o, d) : sky(d); }
      void main() {
        vec3 n = normalize(vP - vC), v = normalize(vP - cameraPosition), d = reflect(v, n), c = vec3(-1.); float best = 1e3;
        for (int i = 0; i < 4; i++) { vec2 k = i == 0 ? vN.xy : i == 1 ? vN.zw : i == 2 ? vM.xy : vM.zw; vec3 m = vP - vec3(k.x, vC.y, k.y); float b = dot(m, d), q = b * b - dot(m, m) + ${(R * R).toFixed(4)}; if (q > 0. && b < 0.) { float t = -b - sqrt(q); if (t > 0. && t < best) { best = t; vec3 p = vP + d * t, n2 = normalize(p - vec3(k.x, vC.y, k.y)); c = look(p, reflect(d, n2)) * .8; } } }
        if (c.x < 0.) c = look(vP, d);
        float f = pow(1. - max(dot(-v, n), 0.), 5.); c *= mix(vec3(.8, .81, .83), vec3(1.), f);
        gl_FragColor = vec4(c, 1.); }`,
  });
  const mesh = new THREE.InstancedMesh(geo, steel, N); mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);

  const r = rng(12), P = new Float32Array(N * 3), V = new Float32Array(N * 3), goal: [number, number, number][] = [];
  for (let i = 0; i < N; i++) { P[i * 3] = (r() - 0.5) * 25; P[i * 3 + 1] = 5 + r() * 26; P[i * 3 + 2] = (r() - 0.5) * 13 + 1; V[i * 3] = r() - 0.5; V[i * 3 + 2] = r() - 0.5; }
  BARS.forEach((n, c) => { for (let j = 0; j < n; j++) goal.push([U.uX.value + (c - 6) * 1.17, U.uZ.value - j * 0.86, j / 14]); });
  // the ball nearest to its place takes it, so nobody crosses the whole table
  const place = new Int32Array(N); let placed = false;
  const assign = () => { const free = new Set(goal.map((_, i) => i)); [...Array(N).keys()].sort((a, b) => P[a * 3] - P[b * 3]).forEach((i) => { let b = -1, d = 1e9; for (const g of free) { const e = Math.abs(goal[g][0] - P[i * 3]) * 2 + Math.abs(goal[g][1] - P[i * 3 + 2]); if (e < d) { d = e; b = g; } } place[i] = b; free.delete(b); }); };
  const tilt = new THREE.Vector2(), hand = new THREE.Vector3(0, 0, 99), was = new THREE.Vector3(), push = new THREE.Vector3(), ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R);
  let wide = 15, deep = 8, tall = false, shock = 0, back = 34, live = false;

  const step = (h: number, m: number) => {
    const rise = U.uRise.value * TOP;
    for (let i = 0; i < N; i++) {
      const a = i * 3; let x = P[a], y = P[a + 1], z = P[a + 2], vx = V[a], vy = V[a + 1], vz = V[a + 2];
      const d = rise > 0.12 ? at(x, z) : 3, on = d < -0.12, base = on ? rise : 0;
      if (m > 0.02) {
        const g = goal[place[i]], k = ease(m * 1.9 - g[2] * 0.55 - (i % 7) * 0.03) * 46;
        vx += ((g[0] - x) * k - vx * k * 0.24) * h; vz += ((g[1] - z) * k - vz * k * 0.24) * h;
      }
      if (m < 0.5) {
        vx += tilt.x * 11 * h; vz += tilt.y * 11 * h; const f = Math.exp(-h * (y < base + R + 0.03 ? 0.55 : 0.05)); vx *= f; vz *= f;
        if (live) { const ex = x - hand.x, ez = z - hand.z, q = Math.hypot(ex, ez) + 1e-3; if (q < 2) { const s = (1 - q / 2) ** 2; vx += (ex / q) * s * 60 * h + push.x * s * h * 9; vz += (ez / q) * s * 60 * h + push.z * s * h * 9; } }
      }
      vy -= 30 * h; x += vx * h; y += vy * h; z += vz * h;
      const sink = U.uBars.value * 0.16, ground = base + R - sink;
      if (y < ground) { y = Math.max(y, ground - 0.2); if (y < ground) y += (ground - y) * 0.5; if (vy < 0) vy = vy < -1.2 ? -vy * 0.38 : 0; }
      if (rise > 0.12 && y - R < rise - 0.12) {
        const c = at(x, z); if (c < R * 0.96) { const e = 0.05, gx = at(x + e, z) - at(x - e, z), gz = at(x, z + e) - at(x, z - e), l = Math.hypot(gx, gz) || 1, nx = gx / l, nz = gz / l, o = Math.min(0.12, R * 0.96 - c); x += nx * o; z += nz * o; const v = vx * nx + vz * nz; if (v < 0) { vx -= nx * v * 1.42; vz -= nz * v * 1.42; } }
      } else if (rise > 0.12 && on) { const e = 0.15, gx = at(x + e, z) - at(x - e, z), gz = at(x, z + e) - at(x, z - e); vx += gx * 9 * h; vz += gz * 9 * h; }
      if (m < 0.3) { if (Math.abs(x) > wide) { x = Math.sign(x) * wide; vx *= -0.5; } if (z > deep) { z = deep; vz *= -0.5; } else if (z < -7.6) { z = -deep; vz *= -0.5; } }
      P[a] = x; P[a + 1] = y; P[a + 2] = z; V[a] = vx; V[a + 1] = vy; V[a + 2] = vz;
    }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const a = i * 3, b = j * 3, x = P[b] - P[a]; if (x > 2 * R || x < -2 * R) continue; const z = P[b + 2] - P[a + 2]; if (z > 2 * R || z < -2 * R) continue; const y = P[b + 1] - P[a + 1], q = x * x + y * y + z * z;
      if (q >= 4 * R * R || q < 1e-6) continue; const l = Math.sqrt(q), o = (2 * R - l) * 0.5 * (m > 0.4 ? 0.3 : 0.9), nx = x / l, ny = y / l, nz = z / l;
      P[a] -= nx * o; P[a + 2] -= nz * o; P[b] += nx * o; P[b + 2] += nz * o; if (Math.abs(ny) > 0.3) { P[a + 1] -= ny * o; P[b + 1] += ny * o; }
      const v = (V[b] - V[a]) * nx + (V[b + 1] - V[a + 1]) * ny + (V[b + 2] - V[a + 2]) * nz; if (v < 0) { const k = v * 0.86; V[a] += nx * k; V[a + 2] += nz * k; V[b] -= nx * k; V[b + 2] -= nz * k; if (Math.abs(ny) > 0.3) { V[a + 1] += ny * k; V[b + 1] -= ny * k; } }
    }
  };
  const M = new THREE.Matrix4(), aim = new THREE.Vector3(), eye = new THREE.Vector3(); let settled = false;
  return {
    scene, cam,
    size(w, h) { tall = w / h < 0.95; cam.aspect = w / h; const v = Math.tan((cam.fov / 2) * Math.PI / 180); back = tall ? 24 / 2 / (v * cam.aspect) : Math.max(27.5 / 2 / (v * cam.aspect), 15.5 / 2 / v); wide = tall ? 12.2 : back * v * cam.aspect * 0.97; deep = edge - R; cam.updateProjectionMatrix(); },
    tap() { shock = 1; },
    frame({ p, t, dt, pointer, live: on, still: quiet }) {
      const q = ease((p - 0.12) / 0.75), m = ease((p - 0.2) / 0.55);
      U.uRise.value = 1 - ease((p - 0.08) / 0.4); U.uBars.value = ease((p - 0.5) / 0.4); U.uWave.value = -1 + ease((p - 0.1) / 0.8) * 46; ledge.position.y = letters.position.y = -(1 - U.uRise.value) * (TOP + 0.06); ledge.visible = letters.visible = U.uRise.value > 0.001;
      if (m > 0.02 && !placed) { assign(); placed = true; } else if (m <= 0.005) placed = false;
      live = on && m < 0.4;
      tilt.set(damp(tilt.x, live ? pointer.x * 0.36 : Math.sin(t * 0.5) * 0.1, 3, dt), damp(tilt.y, live ? -pointer.y * 0.3 : Math.cos(t * 0.37) * 0.08, 3, dt));
      /* camera: low over the name, then almost straight down on the chart */
      const a = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(tall ? 62 : 54, tall ? 76 : 78, q)), d = back * THREE.MathUtils.lerp(1, tall ? 0.74 : 0.98, q);
      aim.set(THREE.MathUtils.lerp(0, tall ? U.uX.value : 0.75, q), 0, THREE.MathUtils.lerp(tall ? 4.6 : 3.15, tall ? 3.4 : 0.35, q));
      eye.set(aim.x + (quiet ? 0 : -tilt.x * 5 * (1 - q)), Math.sin(a) * d, aim.z + Math.cos(a) * d - tilt.y * 4 * (1 - q)); cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); cam.rotateZ(-tilt.x * 0.05 * (1 - q)); cam.updateMatrixWorld();
      was.copy(hand); if (on) { ray.setFromCamera(pointer, cam); ray.ray.intersectPlane(floor, hand); push.subVectors(hand, was).divideScalar(Math.max(dt, 0.008)).clampLength(0, 40); }
      if (shock) { shock = 0; for (let i = 0; i < N; i++) { const x = P[i * 3] - hand.x, z = P[i * 3 + 2] - hand.z, l = Math.hypot(x, z) + 0.2, s = 16 / (1 + l * l * 0.12); V[i * 3] += (x / l) * s * 0.7; V[i * 3 + 2] += (z / l) * s * 0.7; V[i * 3 + 1] += s * 0.8; } }
      if (quiet && !settled) { settled = true; for (let i = 0; i < 700; i++) step(1 / 120, 0); }
      const n = quiet && m > 0.02 ? 60 : quiet ? 0 : Math.max(1, Math.min(6, Math.round(dt * 120))); for (let i = 0; i < n; i++) step(1 / 120, m);
      U.uFrom.value.set(-9, 7);
      for (let i = 0; i < N; i++) {
        const x = P[i * 3], z = P[i * 3 + 2]; mesh.setMatrixAt(i, M.makeTranslation(x, P[i * 3 + 1], z));
        const best = [1e9, 1e9, 1e9, 1e9], id = [-1, -1, -1, -1];
        for (let j = 0; j < N; j++) { if (j === i) continue; let e = (P[j * 3] - x) ** 2 + (P[j * 3 + 2] - z) ** 2 + (P[j * 3 + 1] - P[i * 3 + 1]) ** 2 * 4, f = j; if (e > best[3] || e > 30) continue; for (let k = 0; k < 4; k++) if (e < best[k]) { const u = best[k], v = id[k]; best[k] = e; id[k] = f; e = u; f = v; } }
        const g = (k: number, c: number) => (id[k] < 0 ? 999 : P[id[k] * 3 + c]); near.setXYZW(i, g(0, 0), g(0, 2), g(1, 0), g(1, 2)); near2.setXYZW(i, g(2, 0), g(2, 2), g(3, 0), g(3, 2));
      }
      mesh.instanceMatrix.needsUpdate = near.needsUpdate = near2.needsUpdate = true;
      const L = studio.look; L.exposure = 0.92; L.bloom = 0.1; L.ao = 0.85; L.aoSize = 1.3; L.aoTint.setRGB(0.22, 0.02, 0.01).lerp(new THREE.Color(0.01, 0.03, 0.2), q); L.focus = d; L.blur = still ? 0 : 1.6 * (1 - q); L.vignette = 0.5;
    },
  };
};
