import * as THREE from "three";
import { U } from "../glsl";
import { black, block, concrete, many, mix, rod, smooth, steel, surface } from "./kit";
import type { Builder } from "./index";

/** A prefabricated house that lifts apart: footings, frame, floor, walls, glass, roof. */
export const home: Builder = ({ group, ground }) => {
  const W = 12.5, D = 6.6, H = 3.1, base = 0.75;
  const metal = black({ color: 0x24282b, rough: 0.5, metal: 0.8 }), light = steel({ color: 0xc4c6c6 });
  const plaster = surface({ color: 0xe9e2d5, rough: 0.82, wear: 0.28, dust: 0.1 });
  const wood = surface({ color: 0x9a6a41, rough: 0.55, wear: 0.4, dust: 0, surface: `float bd = fract(vO.z * 3.4), id = floor(vO.z * 3.4); diffuseColor.rgb *= (.8 + .3 * fract(sin(id * 12.7) * 43.5)) * mix(.45, 1., smoothstep(0., .05, bd)); diffuseColor.rgb *= .9 + .2 * texture2D(tRipple, vec2(vO.x * .06 + id * .3, vO.z * .9)).a;` });
  const wool = surface({ color: 0xd9a441, rough: 1, wear: 0.9, dust: 0 });
  const layers: { g: THREE.Group; up: number }[] = [];
  const layer = (up: number) => { const g = new THREE.Group(); group.add(g); layers.push({ g, up }); return g; };

  const feet = layer(0);
  for (let i = 0; i < 5; i++) for (const z of [-2.6, 2.6]) { const x = -5.4 + i * 2.7, y = ground(x, z); feet.add(block(0.62, 1.1, 0.62, concrete(), x, y + 0.1, z), rod(0.07, 0.07, 0.3, light, x, y + 0.72, z, 12)); }
  const chassis = layer(0.35);
  for (const z of [-D / 2, 0, D / 2]) chassis.add(block(W, 0.24, 0.14, metal, 0, base + 0.12, z, 0.01));
  for (let i = 0; i <= 10; i++) chassis.add(block(0.09, 0.18, D, metal, -W / 2 + (i * W) / 10, base + 0.12, 0, 0.01));
  const under = layer(0.95); under.add(block(W - 0.1, 0.12, D - 0.1, wool, 0, base + 0.32, 0, 0.02));
  const deck = layer(1.45); deck.add(block(W, 0.1, D, wood, 0, base + 0.45, 0, 0.01));
  // a lived-in room: sofa, table, lamp, bed, partition
  const cloth = surface({ color: 0x7d6a58, rough: 0.95, wear: 0.4, dust: 0 }), y0 = base + 0.5;
  deck.add(block(2.5, 0.42, 0.95, cloth, -3.2, y0 + 0.26, -1.9, 0.12), block(2.5, 0.75, 0.28, cloth, -3.2, y0 + 0.5, -2.3, 0.1), block(1.2, 0.07, 0.7, wood, -3.2, y0 + 0.38, -0.5), rod(0.03, 0.03, 0.36, metal, -3.2, y0 + 0.18, -0.5, 10), block(1.9, 0.42, 2.1, surface({ color: 0xe6ddcf, rough: 0.95, wear: 0.2, dust: 0 }), 4.3, y0 + 0.25, -1.7, 0.12), block(0.1, H - 0.15, 3.6, plaster, 1.3, y0 + H / 2 - 0.05, -1.4));
  const bulb = surface({ color: 0x332211, rough: 0.5, wear: 0, dust: 0, glow: 0xffb878, glowPower: 9 });
  deck.add(rod(0.02, 0.02, 1.7, metal, -1.5, y0 + 0.85, -2.2, 8), rod(0.13, 0.26, 0.32, bulb, -1.5, y0 + 1.8, -2.2, 28));
  const frame = layer(1.7);
  for (const x of [-W / 2 + 0.07, -2, 1.3, W / 2 - 0.07]) for (const z of [-D / 2 + 0.07, D / 2 - 0.07]) frame.add(block(0.13, H, 0.13, metal, x, y0 + H / 2, z, 0.01));
  for (const z of [-D / 2 + 0.07, D / 2 - 0.07]) frame.add(block(W, 0.16, 0.13, metal, 0, y0 + H, z, 0.01));
  for (const x of [-W / 2 + 0.07, W / 2 - 0.07]) frame.add(block(0.13, 0.16, D, metal, x, y0 + H, 0, 0.01));

  /* walls slide outwards */
  const sides: { m: THREE.Object3D; d: THREE.Vector3 }[] = [];
  const wall = layer(1.75), slide = (m: THREE.Object3D, x: number, z: number) => { wall.add(m); sides.push({ m, d: new THREE.Vector3(x, 0, z).add(m.position), }); m.userData.home = m.position.clone(); return m; };
  slide(block(W, H - 0.12, 0.16, plaster, 0, y0 + H / 2, -D / 2, 0.01), 0, -2.6);
  slide(block(0.16, H - 0.12, D, plaster, W / 2, y0 + H / 2, 0, 0.01), 2.2, 0);
  slide(block(0.16, H - 0.12, D * 0.45, plaster, -W / 2, y0 + H / 2, -D * 0.27, 0.01), -2.2, 0);
  slide(block(2.6, H - 0.12, 0.16, plaster, W / 2 - 1.4, y0 + H / 2, D / 2, 0.01), 0, 2.4);
  const slats = many(new THREE.BoxGeometry(0.06, H - 0.12, 0.12), surface({ color: 0x8b5f3b, rough: 0.6, wear: 0.3, dust: 0 }), 22), M = new THREE.Matrix4();
  for (let i = 0; i < 22; i++) slats.setMatrixAt(i, M.makeTranslation(1.35 + i * 0.1, 0, 0));
  slats.position.set(0, y0 + H / 2, D / 2); slide(slats, 0, 2.4);
  const glass = surface({ color: 0x9fb4b8, rough: 0.02, metal: 0.1, wear: 0, dust: 0, mirror: true, opacity: 0.2, surface: `float fr = pow(1. - abs(dot(normalize(cameraPosition - vW), normalize(cross(dFdx(vW), dFdy(vW))))), 3.); diffuseColor.a = mix(.16, .85, fr);` });
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(-W / 2 + 0.98 + i * 1.86, y0 + H / 2, D / 2); const pane = block(1.78, H - 0.2, 0.04, glass, 0, 0, 0, 0); pane.userData.shadow = false; p.add(pane, block(0.05, H - 0.14, 0.09, metal, -0.9, 0, 0, 0), block(0.05, H - 0.14, 0.09, metal, 0.9, 0, 0, 0), block(1.84, 0.05, 0.09, metal, 0, H / 2 - 0.1, 0, 0), block(1.84, 0.05, 0.09, metal, 0, -H / 2 + 0.1, 0, 0)); slide(p, 0, 3.6); }
  const fill = layer(3.3); fill.add(block(W - 0.1, 0.14, D - 0.1, wool, 0, y0 + H + 0.12, 0, 0.02));
  const roof = layer(4.4);
  roof.add(block(W + 1.7, 0.2, D + 2, plaster, 0.1, y0 + H + 0.3, 0.45, 0.02), block(W + 1.74, 0.07, D + 2.04, metal, 0.1, y0 + H + 0.43, 0.45, 0.01), block(1.5, 0.5, 0.9, light, 3.6, y0 + H + 0.72, -1.4));
  for (let i = 0; i < 3; i++) { const s = block(1.7, 0.05, 2.4, surface({ color: 0x0b1524, rough: 0.12, metal: 0.4, wear: 0.05, dust: 0, mirror: true }), -4 + i * 1.85, y0 + H + 0.8, -0.4, 0.01); s.rotation.x = 0.22; roof.add(s); }
  let e = 0; const lampAt = new THREE.Vector3();
  return {
    update({ p, dt, t, pointer }) {
      const want = smooth((p + 0.42) / 0.78) * (1 + pointer.y * 0.14);
      e += (want - e) * Math.min(1, dt * 5);
      layers.forEach(({ g, up }, i) => { g.position.y = up * e * 1.02 + Math.sin(t * 0.5 + i * 0.7) * 0.025 * e; });
      for (const s of sides) s.m.position.lerpVectors(s.m.userData.home, s.d, e * 0.72);
      group.localToWorld(lampAt.set(-1.6, y0 + 1.7 + layers[3].up * e, -1.2));
      U.uLamp.value.set(lampAt.x, lampAt.y, lampAt.z, 2.6); U.uLampCol.value.set(1, 0.56, 0.24).multiplyScalar(mix(7, 4, e));
    },
  };
};
