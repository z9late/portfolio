import * as THREE from "three";
import { surface } from "./kit";
import { canvas, text } from "../screens";
import type { Builder } from "./index";

type Slice = [y: number, halfWidth: number, halfDepth: number, squareness: number];
/** Skin a stack of rounded slices. Real bottles are rarely round, so a lathe is not enough. */
function slices(s: Slice[], per: number) {
  const rows: Slice[] = [];
  for (let i = 0; i < s.length - 1; i++) for (let k = 0; k < per; k++) {
    const a = s[Math.max(0, i - 1)], b = s[i], c = s[i + 1], d = s[Math.min(s.length - 1, i + 2)], t = k / per;
    rows.push(b.map((_, j) => { const v = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return Math.min(Math.max(b[j], c[j]), Math.max(Math.min(b[j], c[j]), v)); }) as Slice);
  }
  rows.push(s[s.length - 1]);
  return rows;
}
function loft(rows: Slice[], around = 96) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], top = rows[rows.length - 1][0];
  rows.forEach(([y, w, d, q]) => { for (let i = 0; i <= around; i++) { const a = (i / around) * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), e = 2 / q; pos.push(Math.sign(c) * Math.abs(c) ** e * w, y, Math.sign(z) * Math.abs(z) ** e * d); uv.push(i / around, y / top); } });
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < around; i++) { const a = r * (around + 1) + i, b = a + around + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // close the seam in the shading
  const n = g.getAttribute("normal");
  for (let r = 0; r < rows.length; r++) { const a = r * (around + 1), b = a + around, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
const label = (ink: string, back: string, line: string, big: string, small: string) => canvas(640, 900, (g) => {
  g.fillStyle = back; g.fillRect(0, 0, 640, 900);
  g.strokeStyle = line; g.lineWidth = 7; g.strokeRect(30, 30, 580, 840);
  g.beginPath(); g.arc(320, 270, 130, 0, 6.3); g.stroke();
  text(g, "Dr.", 320, 318, 138, 700, ink, "center"); text(g, big, 320, 560, 92, 640, ink, "center"); text(g, small, 320, 636, 44, 480, ink, "center");
  g.fillStyle = line; g.fillRect(220, 720, 200, 7);
});

/** Three bottles as tall as houses, lit like a perfume advert. */
export const store: Builder = ({ group, ground }) => {
  const make = (s: Slice[], skin: THREE.Material, cap: Slice[], capSkin: THREE.Material, tag: THREE.Texture, box: [number, number, number, number], x: number, z: number, sink: number, tilt: [number, number, number]) => {
    const b = new THREE.Group(); b.position.set(x, ground(x, z) - sink, z); b.rotation.set(...tilt); group.add(b);
    const rows = slices(s, 7);
    b.add(new THREE.Mesh(loft(rows), skin), new THREE.Mesh(loft(slices(cap, 4), 72), capSkin));
    // the label wraps the front of the bottle
    const [lw, lh, ly, off] = box, g = new THREE.PlaneGeometry(lw, lh, 40, 24), p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), y = p.getY(i) + ly; let k = 0; while (k < rows.length - 2 && rows[k + 1][0] < y) k++;
      const f = Math.min(1, Math.max(0, (y - rows[k][0]) / (rows[k + 1][0] - rows[k][0]))), w = rows[k][1] + (rows[k + 1][1] - rows[k][1]) * f, d = rows[k][2] + (rows[k + 1][2] - rows[k][2]) * f, q = rows[k][3] + (rows[k + 1][3] - rows[k][3]) * f;
      p.setXYZ(i, px, y, d * Math.max(0, 1 - Math.abs(px / w) ** q) ** (1 / q) + off);
    }
    g.computeVertexNormals();
    b.add(new THREE.Mesh(g, surface({ rough: 0.34, wear: 0.05, dust: 0, map: tag })));
    return b;
  };
  const gold = surface({ color: 0xd8a24a, rough: 0.2, metal: 1, wear: 0.12, dust: 0, mirror: false });
  const ink = surface({ color: 0x050506, rough: 0.055, metal: 0, wear: 0.03, dust: 0.45, mirror: true });
  const violet = surface({ color: 0x3a1663, rough: 0.09, wear: 0.04, dust: 0.4, mirror: true }), rose = surface({ color: 0xb8375c, rough: 0.09, wear: 0.04, dust: 0.4, mirror: true }), white = surface({ color: 0xeee8de, rough: 0.3, wear: 0.08, dust: 0 });
  const big = make([[0, 1.75, 1.05, 3.4], [0.25, 1.95, 1.2, 3.2], [1.4, 1.98, 1.22, 3], [3.4, 1.8, 1.15, 2.9], [5.2, 1.86, 1.18, 2.8], [6.5, 1.62, 1.06, 2.6], [7.3, 1.05, 0.86, 2.3], [7.75, 0.74, 0.74, 2], [8.05, 0.7, 0.7, 2]], ink,
    [[7.95, 0.92, 0.92, 2], [8.02, 0.96, 0.96, 2], [9.25, 0.88, 0.88, 2], [9.42, 0.8, 0.8, 2], [9.46, 0.02, 0.02, 2]], gold, label("#f0c87c", "#0c0a0b", "#d8a24a", "Royal", "Abaya care"), [2.5, 3.5, 3.5, 0.012], -0.3, 0, 0.7, [0, 0.2, 0]);
  const mid = make([[0, 1.15, 0.8, 2.8], [0.2, 1.3, 0.9, 2.8], [1.6, 1.22, 0.86, 2.6], [2.9, 0.92, 0.72, 2.4], [4, 1.12, 0.8, 2.4], [5, 0.86, 0.68, 2.2], [5.6, 0.5, 0.5, 2], [5.9, 0.46, 0.46, 2]], rose,
    [[5.8, 0.58, 0.58, 2], [5.86, 0.62, 0.62, 2], [6.5, 0.5, 0.5, 2], [6.62, 0.24, 0.24, 2], [7.1, 0.18, 0.18, 2], [7.12, 0.01, 0.01, 2]], white, label("#7c1c3a", "#f7e9e6", "#c9526f", "Dish", "Rose"), [1.5, 1.35, 1.35, 0.012], 5.3, -1.6, 0.5, [0.03, -0.3, -0.05]);
  const small = make([[0, 1.3, 0.95, 3.2], [0.2, 1.45, 1.05, 3], [2, 1.42, 1.02, 3], [3.5, 1.3, 0.96, 2.8], [4.4, 0.85, 0.75, 2.3], [4.9, 0.52, 0.52, 2], [5.1, 0.5, 0.5, 2]], violet,
    [[5, 0.66, 0.66, 2], [5.06, 0.7, 0.7, 2], [5.9, 0.64, 0.64, 2], [6.0, 0.56, 0.56, 2], [6.03, 0.02, 0.02, 2]], white, label("#ffffff", "#5b2a94", "#c8a6f0", "Citrus", "Degreaser"), [1.9, 2.2, 1.9, 0.012], -5.4, -2.6, 0.9, [-0.05, 0.42, 0.1]);
  return {
    update({ t, p, pointer }) {
      big.rotation.y = 0.2 + Math.sin(t * 0.16) * 0.12 + p * 0.5 + pointer.x * 0.25; mid.rotation.y = -0.3 + Math.sin(t * 0.13 + 2) * 0.1 + pointer.x * 0.15; small.rotation.y = 0.42 + Math.sin(t * 0.12 + 4) * 0.08 + pointer.x * 0.12;
    },
  };
};
