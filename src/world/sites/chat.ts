import * as THREE from "three";
import { black, block, concrete, flow, rod, steel, surface } from "./kit";
import { canvas, box, text } from "../screens";
import type { Builder } from "./index";

/** Two concrete listening dishes face each other. A question crosses the gap, and an answer comes back from the documents. */
export const chat: Builder = ({ group, ground, low }) => {
  const cast = concrete({ color: 0xbfb1a0, dust: 1.1, wear: 1, surface: `
    // the lines left by the boards it was cast in
    float seam = abs(fract(vO.y * 1.15 + .5) - .5); diffuseColor.rgb *= mix(.8, 1., smoothstep(.0, .012, seam)); ` });
  const R = 5, deep = 1.55;
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) { const x = (i / 40) * R; prof.push(new THREE.Vector2(x, (x / R) ** 2 * deep)); }
  prof.push(new THREE.Vector2(R + 0.42, deep), new THREE.Vector2(R + 0.42, deep - 0.55));
  for (let i = 40; i >= 0; i--) { const x = (i / 40) * R; prof.push(new THREE.Vector2(x, (x / R) ** 2 * deep - 0.75)); }
  prof.reverse();
  const geo = new THREE.LatheGeometry(prof, 96);
  const metal = steel(), dark = black();
  const bulb = (c: number) => surface({ color: 0x111111, rough: 0.3, wear: 0, dust: 0, glow: c, glowPower: 9 });
  const focus: THREE.Vector3[] = [], dish: THREE.Matrix4[] = [];
  [-1, 1].forEach((sgn, k) => {
    const d = new THREE.Group(), z = k ? -2.5 : 0.5, x = sgn * 9.7;
    d.position.set(x, R + 0.1 + ground(x, z), z); d.rotation.y = -sgn * (Math.PI / 2 - (k ? 0.52 : 0.4));
    const m = new THREE.Mesh(geo, cast); m.rotation.x = Math.PI / 2; m.scale.y = 1; d.add(m);
    // what holds it up
    d.add(block(1.5, R * 1.5, 1.7, cast, 0, -R * 0.42, -1.6), block(6.6, 1.5, 3.4, cast, 0, -R - 0.1, -1));
    const f = (R * R) / (4 * deep) * 0.92;
    const mast = rod(0.05, 0.09, R + 0.5, metal, 0, -(R + 0.5) / 2, f, 16); d.add(mast);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 20), bulb(k ? 0xffa24a : 0x7fc4ff)); ball.position.z = f; d.add(ball);
    const cup = rod(0.34, 0.2, 0.34, dark, 0, 0, f - 0.3, 24); cup.rotation.x = Math.PI / 2; d.add(cup);
    group.add(d); d.updateMatrix(); focus.push(new THREE.Vector3(0, 0, f).applyMatrix4(d.matrix)); dish.push(d.matrix.clone());
  });
  /* rays leave one lamp, bounce straight across from dish to dish, and gather at the other */
  const ways: THREE.Curve<THREE.Vector3>[] = [], back: THREE.Curve<THREE.Vector3>[] = [], n = 26;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, q = Math.sqrt((i + 0.5) / n) * R * 0.94, on = (k: number, s: number) => new THREE.Vector3(Math.cos(a) * q * s, Math.sin(a) * q, (q / R) ** 2 * deep + 0.1).applyMatrix4(dish[k]);
    const path = (l: THREE.Vector3[]) => { const p = new THREE.CurvePath<THREE.Vector3>(); for (let j = 1; j < l.length; j++) p.add(new THREE.LineCurve3(l[j - 1], l[j])); return p; };
    const L = [focus[0], on(0, 1), on(1, -1), focus[1]];
    (i % 2 ? ways : back).push(path(i % 2 ? L : [...L].reverse()));
  }
  const ask = flow(ways, low ? 900 : 2200, { colors: [new THREE.Color("#6db8ff")], size: 0.13, spread: 0.06, speed: 0.11, power: 8 });
  const tell = flow(back, low ? 900 : 2200, { colors: [new THREE.Color("#ff9d45")], size: 0.13, spread: 0.06, speed: 0.11, power: 8 });
  group.add(ask.mesh, tell.mesh);
  /* the five kinds of document it reads */
  const names = ["Docs", "Sheets", "Slides", "PDFs", "Text"];
  names.forEach((name, i) => {
    const t = canvas(420, 640, (g) => {
      box(g, 0, 0, 420, 640, "#f1ece2"); text(g, name, 40, 92, 58, 640, "#1c1a17");
      for (let k = 0; k < 11; k++) box(g, 40, 150 + k * 40, k % 4 === 3 ? 170 : 300 + ((k * 37) % 44), 12, k === (i * 3 + 2) % 11 ? "#e58a2e" : "#c6bcab", 4);
    });
    const x = -3.4 + i * 1.9, z = 5 + Math.sin(i * 1.3) * 0.5, y = ground(x, z);
    const s = block(1.6, 2.44, 0.1, surface({ color: 0xffffff, rough: 0.6, wear: 0.1, dust: 0.25, map: t }), x, y + 0.92, z, 0);
    s.rotation.set(-0.1, -0.1 + i * 0.03, (i - 2) * 0.016); group.add(s);
  });
  return { update({ ratio }) { ask.u.uPx.value = tell.u.uPx.value = ratio; } };
};
