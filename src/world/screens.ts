import * as THREE from "three";
import { rng } from "./random";

/** Everything the mirrors show is drawn here, with made-up figures, so the page carries no company data. */
type G = CanvasRenderingContext2D;
export type Rect = [number, number, number, number]; // x, y, w, h in 0..1 from the top left
const FONT = '"Mona Sans Variable", system-ui, sans-serif';
const BACK = "#0a0f14", CARD = "#121a21", TEXT = "#f4efe6", SOFT = "#93a1ab", LINE = "#26323b", SUN = "#ffb35c", COOL = "#6fa8c4";

export function canvas(w: number, h: number, draw: (g: G) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export const box = (g: G, x: number, y: number, w: number, h: number, c: string, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const text = (g: G, s: string, x: number, y: number, size: number, weight = 500, c = TEXT, align: CanvasTextAlign = "left") => { g.fillStyle = c; g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.fillText(s, x, y); };

type Chart = "bars" | "line" | "split" | "rows" | "ring";
function chart(g: G, kind: Chart, x: number, y: number, w: number, h: number, r: () => number) {
  if (kind === "bars") { const n = 9, bw = w / n; for (let i = 0; i < n; i++) { const v = h * (0.3 + r() * 0.7); box(g, x + i * bw, y + h - v, bw * 0.62, v, i === 6 ? SUN : "#33566a", 3); } }
  if (kind === "line") {
    const p: [number, number][] = Array.from({ length: 12 }, (_, i) => [x + (i / 11) * w, y + h * (0.8 - (i / 11) * 0.5 + (r() - 0.5) * 0.34)]);
    g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.strokeStyle = SUN; g.lineWidth = Math.max(3, h * 0.05); g.lineJoin = "round"; g.stroke();
    g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fillStyle = "rgba(255,179,92,.13)"; g.fill();
  }
  if (kind === "split") { const a = 0.45 + r() * 0.2, b = 0.2 + r() * 0.1, t = h * 0.34, yy = y + h * 0.4; box(g, x, yy, w * a - 4, t, SUN, 4); box(g, x + w * a, yy, w * b - 4, t, COOL, 4); box(g, x + w * (a + b), yy, w * (1 - a - b), t, LINE, 4); }
  if (kind === "rows") for (let i = 0; i < 4; i++) { const yy = y + (i * h) / 4 + h * 0.06; box(g, x, yy, w, h * 0.12, LINE, 4); box(g, x, yy, w * (0.92 - i * 0.17 - r() * 0.08), h * 0.12, i ? COOL : SUN, 4); }
  if (kind === "ring") {
    const R = Math.min(w, h) * 0.42; g.lineWidth = R * 0.36; g.strokeStyle = LINE; g.beginPath(); g.arc(x + w / 2, y + h / 2, R, 0, 6.3); g.stroke();
    g.strokeStyle = SUN; g.beginPath(); g.arc(x + w / 2, y + h / 2, R, -1.57, -1.57 + 6.28 * (0.7 + r() * 0.25)); g.stroke();
  }
}

/** Thirteen cards in rows of four, five and four: one for each of the old reports. */
export const HR: Rect[] = [4, 5, 4].flatMap((n, row) => Array.from({ length: n }, (_, i): Rect => [i / n, row / 3, 1 / n, 1 / 3]));
const CARDS: [string, string, Chart][] = [
  ["Headcount", "412", "line"], ["Attendance today", "96%", "ring"], ["Overtime hours", "1,280", "bars"], ["On leave", "23", "rows"],
  ["New starters", "9", "bars"], ["Leavers", "4", "line"], ["Late arrivals", "17", "bars"], ["Contracts ending", "11", "rows"], ["Training done", "78%", "ring"],
  ["By department", "6", "rows"], ["Leave balance", "14 days", "split"], ["Permits to renew", "8", "bars"], ["Payroll check", "Matched", "line"],
];
export const people = () => canvas(2048, 1152, (g) => {
  const r = rng(7);
  box(g, 0, 0, 2048, 1152, BACK);
  HR.forEach(([x, y, w, h], i) => {
    const X = x * 2048 + 8, Y = y * 1152 + 8, W = w * 2048 - 16, H = h * 1152 - 16, [t, v, k] = CARDS[i];
    box(g, X, Y, W, H, CARD, 12);
    text(g, t, X + 28, Y + 54, 30, 520, SOFT); text(g, v, X + 26, Y + 128, 68, 620);
    chart(g, k, X + 28, Y + 168, W - 56, H - 200, r);
  });
});
/** The other finished pages, thirteen of them on a four by four sheet. */
export const cellOf = (i: number): Rect => [(i % 4) / 4, Math.floor(i / 4) / 4, 1 / 4, 1 / 4];
export const pages = () => canvas(2048, 1152, (g) => {
  const kinds: Chart[] = ["bars", "line", "rows", "ring", "split"];
  box(g, 0, 0, 2048, 1152, BACK);
  for (let p = 0; p < 16; p++) {
    const r = rng(200 + p), X = (p % 4) * 512, Y = Math.floor(p / 4) * 288;
    box(g, X + 14, Y + 14, 80 + r() * 70, 12, SOFT, 4); box(g, X + 440, Y + 12, 56, 16, SUN, 8);
    for (let i = 0; i < 4; i++) { box(g, X + 12 + i * 123, Y + 40, 117, 58, CARD, 5); box(g, X + 22 + i * 123, Y + 50, 46, 7, SOFT, 3); box(g, X + 22 + i * 123, Y + 66, 52 + r() * 40, 19, TEXT, 4); }
    box(g, X + 12, Y + 106, 300, 168, CARD, 5); chart(g, kinds[(p * 2 + Math.floor(p / 5)) % 5], X + 28, Y + 122, 268, 136, r);
    box(g, X + 320, Y + 106, 180, 168, CARD, 5); chart(g, kinds[(p * 3 + 2 + Math.floor(p / 4)) % 5], X + 334, Y + 122, 152, 136, r);
  }
});
