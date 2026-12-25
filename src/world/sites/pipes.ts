import * as THREE from "three";
import { black, block, concrete, flow, hollow, steel, surface } from "./kit";
import type { Builder } from "./index";

/** The four systems hidden in a house, pulled out of the ground and left running. */
export const pipes: Builder = ({ group, ground, low }) => {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const inside = black({ color: 0x0c0d0e, rough: 0.35, metal: 0, dust: 0 });
  // black polyethylene with four coloured stripes, the way site pipe is marked
  const skin = (c: string) => surface({ color: 0x101214, rough: 0.3, wear: 0.25, dust: 0.5, head: "varying vec2 vT;", vertex: "vT = uv;", uniforms: { uMark: { value: new THREE.Color(c) } },
    surface: `` });
  const systems: { c: string; r: number; pts: THREE.Vector3[] }[] = [
    { c: "#2f7fe0", r: 0.95, pts: [V(-13, -3, -9), V(-10.5, 2.4, -8), V(-6, 6.6, -6), V(0, 7.3, -3.4), V(4.6, 5.6, -0.4), V(6.6, 4.3, 2.8)] },
    { c: "#e2472f", r: 0.62, pts: [V(-13.5, -3, -6), V(-11, 1.6, -5), V(-7, 4.6, -3.6), V(-1.6, 5.2, -1.6), V(2, 4, 1.2), V(3.3, 2.9, 4)] },
    { c: "#f0a020", r: 0.45, pts: [V(-11, -3, -3.4), V(-9.4, 0.8, -2.8), V(-6.4, 2.9, -1.6), V(-2.6, 3.3, 0.6), V(0.2, 2.6, 3), V(0.9, 1.9, 5)] },
    { c: "#35a86b", r: 0.78, pts: [V(12, -3, -10), V(11.4, 3, -8.6), V(10.4, 8, -6), V(8.6, 9.4, -2.6), V(7.4, 8.6, 0.6), V(7.2, 7.2, 3)] },
  ];
  const curves = systems.map((s) => new THREE.CatmullRomCurve3(s.pts, false, "centripetal"));
  systems.forEach((s, i) => {
    const m = skin(s.c), cook = m.onBeforeCompile;
    m.onBeforeCompile = (x, g) => {
      cook.call(m, x, g);
      x.fragmentShader = x.fragmentShader.replace("uniform float uWear, uDust;", "uniform float uWear, uDust; uniform vec3 uMark;").replace("float above = vW.y", "float st = abs(fract(vT.y * 4.) - .5); float mk = smoothstep(.085, .075, st); diffuseColor.rgb = mix(diffuseColor.rgb, uMark, mk);\n        float above = vW.y");
    };
    group.add(hollow(curves[i], s.r, s.r * 0.13, m, inside, 160));
  });
  /* water, drawn as light: it runs down the pipe, leaves the mouth and falls to the sand */
  const falls = curves.flatMap((c, i) => {
    const e = c.getPointAt(1), d = c.getTangentAt(1), r = systems[i].r * 0.72;
    return Array.from({ length: 7 }, (_, k) => {
      const a = k * 2.4, q = Math.sqrt((k + 0.4) / 7) * r, side = V(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side), s = e.clone().addScaledVector(side, Math.cos(a) * q).addScaledVector(up, Math.sin(a) * q - r * 0.25);
      const v = 3.4, pts: THREE.Vector3[] = [s.clone().addScaledVector(d, -1.6)];
      for (let n = 0; n <= 10; n++) { const t = n * 0.13, p = s.clone().addScaledVector(d, v * t); p.y -= 4.9 * t * t; if (p.y < ground(p.x, p.z) + 0.05) { pts.push(p); break; } pts.push(p); }
      return new THREE.CatmullRomCurve3(pts);
    });
  });
  const tint = systems.flatMap((s) => Array.from({ length: 7 }, () => new THREE.Color(s.c).lerp(new THREE.Color("#ffffff"), 0.28)));
  const water = flow(falls, low ? 3500 : 11000, { colors: tint, size: 0.05, spread: 0.07, speed: 0.55, power: 2.6, flare: 2.2 });
  group.add(water.mesh);
  /* clamps on concrete feet */
  const cast = concrete({ dust: 0.9 }), metal = steel();
  [[0, 0.42], [1, 0.47], [2, 0.5], [3, 0.36]].forEach(([i, u]) => {
    const p = curves[i].getPointAt(u), t = curves[i].getTangentAt(u), y = ground(p.x, p.z), r = systems[i].r;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.075, 12, 64), metal); ring.position.copy(p); ring.quaternion.setFromUnitVectors(V(0, 0, 1), t); ring.scale.z = 3; group.add(ring);
    const h = p.y - r - y; group.add(block(0.24, h, 0.24, metal, p.x, y + h / 2, p.z, 0.02), block(1.5, 1.1, 1.5, cast, p.x, y + 0.15, p.z));
  });
  return { update({ ratio }) { water.u.uPx.value = ratio; } };
};
