import * as THREE from "three";
import { AIR, U } from "../glsl";
import { surface } from "../material";
import { rng } from "../random";
import { HR, cellOf, pages, people, type Rect } from "../screens";
import type { Builder } from "./index";

/** Five rings, one for each department that kept its own reports: 122 mirrors in all. */
const RINGS = [12, 18, 24, 30, 38], RADII = [14, 19.5, 25, 31, 37.5];
const N = 122, W = 3.3, H = 2.15, TOP = 23.4;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);

export const field: Builder = ({ group, ground }) => {
  const r = rng(33), tower = new THREE.Vector3(0, TOP, 0);
  /* ---- where each mirror stands ---- */
  const home = RINGS.flatMap((n, k) => Array.from({ length: n }, (_, i) => {
    const a = (i + (k % 2) * 0.5 + (r() - 0.5) * 0.12) / n * Math.PI * 2, x = Math.sin(a) * RADII[k], z = Math.cos(a) * RADII[k];
    return { x, z, y: ground(x, z) + 2.5 + r() * 0.35, a, k };
  }));
  // the thirteen HR reports come from the part of the third ring nearest the camera
  const front = home.map((h, i) => ({ i, d: Math.abs(Math.atan2(h.x, h.z)) + Math.abs(h.k - 2) * 9 })).sort((a, b) => a.d - b.d).map((o) => o.i);
  const hrOf = new Map(front.slice(0, 13).sort((a, b) => home[a].x - home[b].x).map((i, n) => [i, n]));

  /* ---- where they go for the HR page and for the fourteen pages ---- */
  interface Spot { p: THREE.Vector3; q: THREE.Quaternion; w: number; h: number; uv: Rect; tex: number }
  const face = (from: THREE.Vector3, to: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(to, from, UP));
  const hrSpot: Spot[] = HR.map(([x, y, w, h]) => ({ p: new THREE.Vector3((x + w / 2 - 0.5) * 17, 11.1 - (y + h / 2) * 9.56, 22), q: new THREE.Quaternion(), w: w * 17 - 0.09, h: h * 9.56 - 0.09, uv: [x, y, w, h], tex: 0 }));
  const wall = (n: number): Spot[] => {
    const col = n % 5, row = Math.floor(n / 5), a = (col - 2) * 0.262, R = 24.6, pw = 6.2, ph = 3.5, c = new THREE.Vector3(Math.sin(a) * R, 13.2 - row * 3.72, 43 - Math.cos(a) * R), q = face(c, new THREE.Vector3(0, c.y, 43));
    const src: Rect = n === 0 ? [0, 0, 1, 1] : cellOf(n - 1);
    const cut: Rect[] = n === 0 ? HR : Array.from({ length: 8 }, (_, i): Rect => [(i % 4) / 4, Math.floor(i / 4) / 2, 1 / 4, 1 / 2]);
    return cut.map(([x, y, w, h]) => ({ p: new THREE.Vector3((x + w / 2 - 0.5) * pw, (0.5 - y - h / 2) * ph, 0).applyQuaternion(q).add(c), q, w: w * pw - 0.03, h: h * ph - 0.03, uv: [src[0] + x * src[2], src[1] + y * src[3], w * src[2], h * src[3]], tex: n === 0 ? 0 : 1 }));
  };
  const order = [7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6].map((n) => n); // which wall panel each page takes; HR is panel 0
  const rest = home.map((_, i) => i).filter((i) => !hrOf.has(i)).sort((a, b) => home[a].x - home[b].x);
  const wallSpot = new Map<number, Spot>();
  const hrWall = wall(0); hrOf.forEach((n, i) => wallSpot.set(i, hrWall[n]));
  order.forEach((panel, j) => wall(panel).forEach((s, n) => wallSpot.set(rest[j * 8 + n], s)));

  /* ---- glass ---- */
  const iUv = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), iOn = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.setAttribute("iUv", iUv); geo.setAttribute("iOn", iOn);
  const texA = people(), texB = pages();
  const glass = surface({
    color: 0x20262b, rough: 0.5, metal: 0.7, mirror: true, wear: 0.12, dust: 0,
    uniforms: { tA: { value: texA }, tB: { value: texB } },
    head: `varying vec4 vRect; varying vec2 vOn; varying vec3 vN0; uniform sampler2D tA, tB;`,
    vertex: `vRect = iUv; vOn = iOn; vN0 = normal;`,
    surface: `
      if (vN0.z < -.5) { // the back: a pressed steel frame with ribs
        vec2 b = abs(vO.xy); float rib = max(step(.46, max(b.x, b.y)), max(step(abs(fract(vO.x * 3. + .5) - .5), .035), step(b.y, .02)));
        diffuseColor.rgb = mix(vec3(.05, .055, .06), vec3(.34, .35, .36), rib); metalnessFactor = mix(.2, .9, rib); roughnessFactor = mix(.7, .38, rib);
      }
      float frontal = step(.5, vN0.z); vec3 pic = vec3(0.);
      if (frontal > .5) {
        vec2 e = min(vO.xy + .5, .5 - vO.xy); float edge = smoothstep(.0, .012, min(e.x * 1.5, e.y));
        metalnessFactor = mix(1., .0, vOn.x); roughnessFactor = mix(.3, .02, edge);
        diffuseColor.rgb = mix(vec3(.3), mix(vec3(.93, .95, .96), vec3(.01, .014, .018), vOn.x), edge);
        vec2 uvp = vRect.xy + vec2(vO.x + .5, .5 - vO.y) * vRect.zw; uvp.y = 1. - uvp.y;
        pic = vOn.y < .5 ? texture2D(tA, uvp).rgb : texture2D(tB, uvp).rgb;
        totalEmissiveRadiance += pic * vOn.x * 1.9;
      }`,
  });
  const cook = glass.onBeforeCompile;
  glass.onBeforeCompile = (s, g) => { cook.call(glass, s, g); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 iUv; attribute vec2 iOn;"); };
  const mirrors = new THREE.InstancedMesh(geo, glass, N); mirrors.frustumCulled = false;
  const steel = surface({ color: 0x8d8f90, rough: 0.42, metal: 0.9, wear: 0.4, dust: 0.3 });
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 1, 12), steel, N); posts.frustumCulled = false;
  const M = new THREE.Matrix4(), QI = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  home.forEach((h, i) => { const g = ground(h.x, h.z) - 0.4, top = h.y - 0.14; posts.setMatrixAt(i, M.compose(P.set(h.x, (g + top) / 2, h.z), QI, S.set(1, top - g, 1))); });
  group.add(mirrors, posts);

  /* ---- the tower every beam is meant for ---- */
  const cast = surface({ color: 0xb9ab99, rough: 0.86, wear: 0.9, dust: 1.2 }), dark = surface({ color: 0x17191b, rough: 0.35, metal: 0.8, wear: 0.4 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.55, TOP - 1.4, 48, 1), cast); shaft.position.y = (TOP - 1.4) / 2 - 0.4;
  const heat = { value: 0 };
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 2.5, 48, 1, true), surface({ color: 0x2a1a10, rough: 0.6, wear: 0.3, dust: 0, uniforms: { uHeat: heat }, head: "uniform float uHeat;", surface: `float fin = .72 + .28 * smoothstep(.2, .6, abs(sin(atan(vO.x, vO.z) * 30.))); totalEmissiveRadiance += vec3(1., .5, .17) * uHeat * fin * smoothstep(1.3, .3, abs(vO.y));` }));
  core.position.y = TOP;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.18, 48), dark), low = cap.clone(); cap.position.y = TOP + 1.34; low.position.y = TOP - 1.34;
  group.add(shaft, core, cap, low);
  for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.7, 0.22), dark), a = (i / 10) * 6.283; f.position.set(Math.sin(a) * 0.98, TOP, Math.cos(a) * 0.98); f.rotation.y = a; group.add(f); }

  /* ---- light in the dusty air ---- */
  const from = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), to = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  const strip = new THREE.InstancedBufferGeometry(); strip.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3)); strip.setIndex([0, 1, 2, 2, 1, 3]);
  const end = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); strip.setAttribute("aEnd", end);
  strip.setAttribute("aFrom", from); strip.setAttribute("aTo", to); strip.instanceCount = N;
  const beams = new THREE.Mesh(strip, new THREE.ShaderMaterial({
    uniforms: U as unknown as Record<string, THREE.IUniform>, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aFrom; attribute vec4 aTo; varying vec2 vS; varying vec3 vP; varying float vK, vEnd; attribute float aEnd;
      void main() {
        vEnd = aEnd; vec3 a = (modelMatrix * vec4(aFrom, 1.)).xyz, b = (modelMatrix * vec4(aTo.xyz, 1.)).xyz;
        vec3 p = mix(a, b, position.x), d = normalize(b - a), s = normalize(cross(d, p - cameraPosition));
        p += s * position.y * mix(1.15, .5, position.x); vS = position.xy; vP = p; vK = aTo.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `varying vec2 vS; varying vec3 vP; varying float vK, vEnd; ${AIR}
      void main() {
        float body = pow(max(1. - vS.y * vS.y, 0.), 2.2);
        float dustv = texture2D(tRipple, vec2(vP.x + vP.z, vP.y) * .07 + vec2(uTime * .012, 0.)).a, d2 = texture2D(tRipple, vec2(vP.x - vP.z, vP.y) * .21 - vec2(uTime * .02, 0.)).a;
        float k = body * vK * smoothstep(0., .05, vS.x) * mix(1., .55, vS.x) * smoothstep(1., .82, vS.x * vEnd) * (.35 + 1.3 * smoothstep(.3, .8, dustv * .6 + d2 * .45));
        gl_FragColor = vec4(uSunCol * k * .027, 1.);
      }`,
  }));
  beams.frustumCulled = false; beams.renderOrder = 9; beams.userData.shadow = false;
  group.add(beams);

  /* ---- motion ---- */
  const aim = home.map(() => new THREE.Vector3(0, 1, 0)), wander = home.map(() => [r() * 6.28, r() * 6.28, r()]);
  const sun = new THREE.Vector3(), goal = new THREE.Vector3(), want = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), inv = new THREE.Quaternion(), free = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3();
  let first = true, warmth = 0;
  return {
    update({ s, t, dt, age, sun: sw, ray, active }) {
      inv.copy(group.quaternion).invert(); sun.copy(sw).applyQuaternion(inv);
      const st = Math.min(s, 4), last = s > 12, scatter = last ? 0 : smooth((st - 0.35) / 0.5) * (1 - smooth((st - 2.35) / 0.4));
      // a point in the air under the pointer, about as far away as the tower
      o.copy(ray.origin).sub(group.position).applyQuaternion(inv); d.copy(ray.direction).applyQuaternion(inv);
      const far = Math.max(8, -o.z / Math.min(-0.05, d.z)); free.copy(o).addScaledVector(d, far); free.y = Math.max(1.5, free.y);
      const hold = active * (last || st < 0.5 ? 1 : 0);
      goal.copy(tower).lerp(free, hold);
      let landed = 0;
      for (let i = 0; i < N; i++) {
        const h = home[i], w = wander[i];
        /* a mirror sends sunlight to a point by facing halfway between that point and the sun */
        want.copy(goal).sub(pos.set(h.x, h.y, h.z)).normalize();
        if (scatter > 0) { const a = w[0] + Math.sin(t * 0.13 + w[1]) * 0.5; n.set(Math.cos(a), 0.25 + w[2] * 0.9, Math.sin(a)).normalize(); want.lerp(n, scatter).normalize(); }
        want.add(sun).normalize();
        aim[i].lerp(want, first ? 1 : 1 - Math.exp(-dt * (2.2 + w[2] * 3.2))).normalize();
        const wake = Math.min(1, Math.max(0, (age - 1 - h.k * 0.45) / 1.6));
        n.copy(aim[i]); if (wake < 1) n.lerp(UP, 1 - smooth(wake)).normalize();
        q.setFromRotationMatrix(M.lookAt(n, P.set(0, 0, 0), Math.abs(n.y) > 0.999 ? Z : UP));

        /* leave the post, fly to the page */
        const hr = hrOf.get(i), W1 = wallSpot.get(i), stagger = (i * 0.618) % 1;
        const go = last ? 0 : smooth((st - 1.3 - stagger * 0.14) / 0.42), to3 = last ? 0 : smooth((st - 2.28 - stagger * 0.2) / 0.42);
        let sw2 = W, sh = H, on = 0, tex = 0, uv: Rect | null = null;
        const fly = (b: Spot, k: number, wa: number, ha: number) => {
          pos.lerp(b.p, k); pos.y += Math.sin(Math.PI * k) * (2 + stagger * 4); pos.x += Math.sin(Math.PI * k) * (stagger - 0.5) * 5;
          q.slerp(b.q, k); sw2 = mix(wa, b.w, k); sh = mix(ha, b.h, k); uv = b.uv; tex = b.tex;
        };
        if (hr !== undefined && go > 0) { fly(hrSpot[hr], go, W, H); on = smooth((go - 0.72) / 0.28); }
        if (W1 && to3 > 0) { fly(W1, to3, sw2, sh); on = Math.max(on, smooth((to3 - 0.7) / 0.3)); }
        mirrors.setMatrixAt(i, M.compose(pos, q, S.set(sw2, sh, 0.07)));
        if (uv) iUv.setXYZW(i, uv[0], uv[1], uv[2], uv[3]);
        iOn.setXY(i, on, tex);

        /* its beam */
        d.copy(n).multiplyScalar(2 * n.dot(sun)).sub(sun);
        const away = Math.max(go * (hr !== undefined ? 1 : 0), to3 * (W1 ? 1 : 0)), dist = pos.distanceTo(goal), len = mix(dist, 26, scatter);
        from.setXYZ(i, pos.x, pos.y, pos.z); to.setXYZW(i, pos.x + d.x * len, pos.y + d.y * len, pos.z + d.z * len, (1 - away) * smooth(wake) * Math.max(0, n.dot(sun)) * 1.6);
        end.setX(i, scatter); // loose beams fade out, aimed ones arrive
        if (scatter < 0.5) landed += (1 - away) * smooth(wake) * Math.max(0, 1 - hold);
      }
      first = false;
      warmth += (Math.max(landed / N, to3all(st) * (last ? 0 : 1)) - warmth) * Math.min(1, dt * 2.5);
      heat.value = 0.4 + warmth * 34;
      mirrors.instanceMatrix.needsUpdate = iUv.needsUpdate = iOn.needsUpdate = end.needsUpdate = from.needsUpdate = to.needsUpdate = true;
    },
    dispose() { texA.dispose(); texB.dispose(); },
  };
};
const to3all = (s: number) => smooth((s - 2.5) / 0.4) * 0.6;
