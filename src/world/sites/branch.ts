import * as THREE from "three";
import { U } from "../glsl";
import { black, block, flow, picture, rod, screen, steel, surface } from "./kit";
import { box, canvas, text } from "../screens";
import type { Builder } from "./index";

/** Branchboard's own canvas, built full size: cards of glass joined by wires that carry light. */
export const branch: Builder = ({ group, ground, low }) => {
  const src = "/media/branch-canvas.webp", frame = black({ rough: 0.35 }), pole = steel();
  const words = canvas(900, 520, (g) => {
    box(g, 0, 0, 900, 520, "#f4f0e6"); text(g, "Keep", 60, 104, 38, 600, "#8a6b2c"); text(g, "the boat, the mountains", 60, 166, 56, 620, "#17181a");
    text(g, "Change", 60, 290, 38, 600, "#8a6b2c"); text(g, "sunset to a clear night", 60, 352, 56, 620, "#17181a"); box(g, 60, 420, 250, 56, "#17181a", 28); text(g, "Run", 185, 459, 32, 620, "#f4f0e6", "center");
  });
  // the pictures are cut from a real screenshot of the tool
  const cards: { x: number; y: number; z: number; w: number; h: number; t: THREE.Texture; ry: number; k: number }[] = [
    { x: -5.2, y: 6.3, z: 0.6, w: 4.6, h: 3.05, t: picture(src, [0.1135, 0.243, 0.229, 0.254]), ry: 0.26, k: 1 },
    { x: -5.4, y: 2.45, z: 2.2, w: 3.7, h: 2.14, t: words, ry: 0.3, k: 0.62 },
    { x: 2.2, y: 7.1, z: -1.8, w: 5.6, h: 3.7, t: picture(src, [0.4845, 0.189, 0.229, 0.256]), ry: -0.02, k: 1.15 },
    { x: 3.6, y: 2.9, z: 0.8, w: 5.2, h: 3.45, t: picture(src, [0.4845, 0.62, 0.229, 0.254]), ry: -0.16, k: 1 },
  ];
  const holders = cards.map((c) => {
    const g = new THREE.Group(); g.position.set(c.x, c.y, c.z); g.rotation.y = c.ry; group.add(g);
    g.add(block(c.w + 0.18, c.h + 0.18, 0.16, frame, 0, 0, -0.06, 0.05));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.h), screen(c.t, c.k)); s.position.z = 0.03; g.add(s);
    for (const sx of [-0.3, 0.3]) { const x = c.x + Math.cos(c.ry) * c.w * sx, z = c.z - Math.sin(c.ry) * c.w * sx - 0.14, y = ground(x, z) - 0.4, top = c.y - c.h / 2; group.add(rod(0.05, 0.06, top - y, pole, x, (y + top) / 2, z, 14)); }
    const dot = surface({ color: 0x111111, rough: 0.3, wear: 0, dust: 0, glow: 0xffc27a, glowPower: 6 });
    for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), dot); b.position.set((sx * (c.w + 0.2)) / 2, 0, 0); g.add(b); }
    return g;
  });
  const port = (i: number, sx: number) => { const c = cards[i]; return new THREE.Vector3((sx * (c.w + 0.34)) / 2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.ry).add(new THREE.Vector3(c.x, c.y, c.z)); };
  const wire = (a: number, b: number, sag: number) => { const p = port(a, 1), q = port(b, -1), d = Math.max(1.6, (q.x - p.x) * 0.62); return new THREE.CubicBezierCurve3(p, p.clone().add(new THREE.Vector3(d, -sag, 0.5)), q.clone().add(new THREE.Vector3(-d, -sag, 0.5)), q); };
  const wires = [wire(0, 2, 0.1), wire(0, 3, 0.4), wire(1, 2, -0.2), wire(1, 3, 0.5)];
  const cable = surface({ color: 0x1a1512, rough: 0.35, wear: 0.1, dust: 0, glow: 0xff9d45, glowPower: 1.5 });
  wires.forEach((w) => group.add(new THREE.Mesh(new THREE.TubeGeometry(w, 90, 0.038, 12), cable)));
  const run = flow(wires, low ? 500 : 1300, { colors: ["#ffb35c", "#ffb35c", "#8fc7ff", "#8fc7ff"].map((c) => new THREE.Color(c)), size: 0.13, spread: 0.13, speed: 0.16, power: 4 });
  group.add(run.mesh);
  const at = new THREE.Vector3();
  return {
    update({ ratio, t, pointer }) {
      run.u.uPx.value = ratio;
      holders.forEach((h, i) => { h.rotation.y = cards[i].ry + pointer.x * 0.05; h.rotation.x = -pointer.y * 0.02 + Math.sin(t * 0.4 + i * 2) * 0.004; });
      group.localToWorld(at.set(0.5, 4.6, 2)); U.uLamp.value.set(at.x, at.y, at.z, 5); U.uLampCol.value.set(1, 0.5, 0.34).multiplyScalar(0.9);
    },
  };
};
