import * as THREE from "three";
import { AIR, TILE, U } from "./glsl";
import { rng } from "./random";

/** Sand carried by the wind: most of it skims the ground, a little hangs in the light. It streams harder as you scroll. */
export class Wind {
  mesh: THREE.Points;
  private u = { uGust: { value: 0 }, uPx: { value: 800 }, uAt: { value: new THREE.Vector3() }, uFlow: { value: 0 } };
  private then = 0;
  constructor(n: number) {
    const r = rng(5), pos = new Float32Array(n * 3), seed = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos.set([r(), r(), r()], i * 3); seed.set([r(), r(), r()], i * 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("seed", new THREE.BufferAttribute(seed, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, ...this.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 seed; varying float vA; varying vec3 vP; uniform float uGust, uPx, uFlow, uTime; uniform vec3 uAt; uniform sampler2D tHeight;
        void main() {
          float skim = step(seed.x, .72), box = mix(46., 90., seed.y);
          vec2 dir = vec2(.94, .34);
          vec2 q = position.xz * box + dir * uFlow * mix(1.6, 5.5, seed.z) * mix(.35, 1., skim);
          q += vec2(sin(uTime * .7 + seed.y * 40.), cos(uTime * .6 + seed.z * 40.)) * .4;
          q = mod(q - uAt.xz, box) - box * .5 + uAt.xz;
          float h = textureLod(tHeight, q / ${TILE}., 0.).x;
          float lift = skim > .5 ? .03 + pow(position.y, 4.) * .9 : .5 + position.y * 15.;
          vec3 p = vec3(q.x, h + lift + sin(uTime * 2. + seed.z * 60.) * .05, q.y);
          vP = p;
          float d = distance(p, cameraPosition), edge = smoothstep(box * .5, box * .32, length(q - uAt.xz));
          // the wind comes in sheets
          float sheet = smoothstep(.35, .8, .5 + .5 * sin(dot(q, vec2(-.34, .94)) * .55 + sin(q.x * .13 + uTime * .3) * 2. + uTime * .25));
          vA = edge * smoothstep(.6, 2.5, d) * mix(.45, sheet, skim) * (.55 + uGust);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          float size = mix(.013, .03, seed.y) * uPx * projectionMatrix[1][1] * .5 / gl_Position.w;
          vA *= min(1., size / 1.4); gl_PointSize = clamp(size, 1.4, 7.);
        }`,
      fragmentShader: `varying float vA; varying vec3 vP; ${AIR}
        void main() {
          float r = length(gl_PointCoord - .5); vec3 v = normalize(vP - cameraPosition);
          float ahead = pow(max(dot(v, uSun), 0.), 6.);
          vec3 c = uSand * (uHor * .35 + uSunCol * (.05 + .9 * ahead));
          gl_FragColor = vec4(c * smoothstep(.5, .1, r) * vA, 1.);
        }`,
    });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  update(cam: THREE.PerspectiveCamera, speed: number, px: number) {
    const t = U.uTime.value, dt = Math.min(0.1, Math.max(0, t - this.then)); this.then = t;
    const gust = Math.min(1.6, speed * 1.4);
    this.u.uGust.value = gust; this.u.uFlow.value += dt * (1 + gust * 3); this.u.uPx.value = px;
    this.u.uAt.value.copy(cam.position).addScaledVector(cam.getWorldDirection(new THREE.Vector3()), 20);
  }
}
