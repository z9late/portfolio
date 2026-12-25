import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { U } from "../glsl";
import { picture, rod, screen, steel, surface } from "./kit";
import type { Builder } from "./index";

/** A loaded barbell dropped in the sand, and the three screens that remember it. */
export const gym: Builder = ({ group, ground }) => {
  const chrome = steel({ color: 0xc9ccd0, rough: 0.16, dust: 0.1, wear: 0.25, mirror: false }), knurl = steel({ color: 0x8d9196, rough: 0.5, dust: 0.1, surface: `float kn = abs(sin((vO.y * 60. + atan(vO.x, vO.z) * 9.))) * abs(sin((vO.y * 60. - atan(vO.x, vO.z) * 9.))); diffuseColor.rgb *= .55 + .6 * kn; roughnessFactor = mix(.65, .3, kn);` });
  const rubber = surface({ color: 0x17181a, rough: 0.62, wear: 0.6, dust: 0.45 }), orange = surface({ color: 0xe05a12, rough: 0.5, wear: 0.4, dust: 0.45 });
  const plate = (R: number, w: number) => new THREE.LatheGeometry([[0.32, -w / 2], [R * 0.36, -w / 2], [R * 0.4, -w * 0.3], [R * 0.76, -w * 0.3], [R * 0.81, -w / 2], [R * 0.97, -w / 2], [R, -w * 0.36], [R, w * 0.36], [R * 0.97, w / 2], [R * 0.81, w / 2], [R * 0.76, w * 0.3], [R * 0.4, w * 0.3], [R * 0.36, w / 2], [0.32, w / 2], [0.32, -w / 2]].map(([a, b]) => new THREE.Vector2(a, b)), 96);
  const bar = new THREE.Group(), R = 1.75;
  bar.add(rod(0.13, 0.13, 8.4, knurl, 0, 0, 0, 40));
  for (const s of [-1, 1]) {
    bar.add(rod(0.3, 0.3, 0.18, chrome, 0, s * 4.2, 0, 40), rod(0.235, 0.235, 2.9, chrome, 0, s * 5.7, 0, 40), rod(0.27, 0.27, 0.1, chrome, 0, s * 7.13, 0, 40));
    [[R, 0.46, rubber], [R, 0.46, orange], [R * 0.78, 0.36, rubber], [R * 0.6, 0.3, rubber]].reduce((y, [r, w, m]) => { const p = new THREE.Mesh(plate(r as number, w as number), m as THREE.Material); p.position.y = s * (y + (w as number) / 2); p.rotation.y = y; bar.add(p); return y + (w as number) + 0.03; }, 4.32);
    const cl = rod(0.42, 0.42, 0.3, chrome, 0, s * 6.25, 0, 40); bar.add(cl);
  }
  bar.position.set(0.4, ground(0, 0) + R - 0.42, 2.2); bar.rotation.set(0, -0.42, Math.PI / 2 - 0.02, "YXZ"); group.add(bar);
  const shell = surface({ color: 0x1b1c1f, rough: 0.28, metal: 0.9, wear: 0.15, dust: 0.3 });
  const phones = ["prog", "full", "sess"].map((n, i) => {
    const w = 2.72, h = 5.5, g = new THREE.Group(), x = -4 + i * 4.2, z = -3.1 + Math.abs(i - 1) * 0.7;
    g.position.set(x, ground(x, z) + h / 2 - 0.35, z); g.rotation.set(-0.05, (1 - i) * 0.2, (i - 1) * -0.025);
    g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.3, 6, 0.14), shell));
    const s = new THREE.Shape(), a = w / 2 - 0.1, b = h / 2 - 0.1, c = 0.3;
    s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.quadraticCurveTo(a, -b, a, -b + c); s.lineTo(a, b - c); s.quadraticCurveTo(a, b, a - c, b); s.lineTo(-a + c, b); s.quadraticCurveTo(-a, b, -a, b - c); s.lineTo(-a, -b + c); s.quadraticCurveTo(-a, -b, -a + c, -b);
    const face = new THREE.ShapeGeometry(s, 12), p = face.getAttribute("position"), uv = face.getAttribute("uv");
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / (2 * a) + 0.5, p.getY(k) / (2 * b) + 0.5);
    const m = new THREE.Mesh(face, screen(picture(`/media/grind-${n}.webp`), 1.5)); m.position.z = 0.155; g.add(m);
    group.add(g);
    return g;
  });
  const at = new THREE.Vector3();
  return {
    update({ pointer, p }) {
      phones.forEach((g, i) => { g.rotation.y = (1 - i) * 0.2 + pointer.x * 0.07; });
      bar.rotation.x = p * 0.5;
      group.localToWorld(at.set(0, 3.2, -0.6)); U.uLamp.value.set(at.x, at.y, at.z, 3.6); U.uLampCol.value.set(1, 0.42, 0.14).multiplyScalar(1.1);
    },
  };
};
