import { rng } from "./random";

/** Everything printed on the sheets is drawn here, so the page carries no real company figures. */
type G = CanvasRenderingContext2D;
export type Rect = [number, number, number, number]; // x, y, w, h in 0..1 from the top left
export const INK = "#15191c", PEN = "#2446c8", SOFT = "#c9d0d6", PALE = "#e7ebee", FONT = '"Mona Sans Variable", system-ui, sans-serif';

const canvas = (w: number, h: number, draw: (g: G) => void) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.textBaseline = "alphabetic";
  draw(g);
  return c;
};
const box = (g: G, x: number, y: number, w: number, h: number, c: string, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const text = (g: G, s: string, x: number, y: number, size: number, weight = 500, c = INK, align: CanvasTextAlign = "left") => { g.fillStyle = c; g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.fillText(s, x, y); };

/* ---------------------------------------------------------- reports filled in by hand */
const TITLES = ["Daily sales", "Stock count", "Attendance", "Machine output", "Raw material", "Overtime", "Deliveries", "Cash report"];
/** A number written in a hurry with a ballpoint. */
function scrawl(g: G, x: number, y: number, w: number, h: number, r: () => number) {
  g.strokeStyle = PEN; g.lineWidth = 2.6; g.lineCap = "round"; g.lineJoin = "round";
  const n = 2 + ((r() * 3) | 0), cw = w / 5;
  for (let i = 0; i < n; i++) {
    const cx = x + i * cw, a = r();
    g.beginPath();
    if (a < 0.25) g.ellipse(cx + cw * 0.35, y + h / 2, cw * 0.3, h * 0.46, 0.2, 0, 6.3);
    else if (a < 0.5) { g.moveTo(cx + cw * 0.45, y); g.lineTo(cx + cw * 0.3, y + h); }
    else if (a < 0.75) { g.moveTo(cx, y + h * 0.1); g.lineTo(cx + cw * 0.6, y); g.lineTo(cx + cw * 0.2, y + h); }
    else { g.moveTo(cx, y + h * 0.2); g.quadraticCurveTo(cx + cw * 0.8, y - h * 0.2, cx + cw * 0.3, y + h * 0.5); g.quadraticCurveTo(cx + cw, y + h * 0.7, cx, y + h); }
    g.stroke();
  }
}
function report(g: G, x: number, y: number, w: number, h: number, k: number) {
  const r = rng(40 + k), m = 38;
  box(g, x, y, w, h, "#fdfdfb");
  text(g, TITLES[k], x + m, y + 72, 36, 650);
  box(g, x + m, y + 92, 130 + r() * 80, 9, SOFT);
  scrawl(g, x + w - 170, y + 48, 130, 26, r);
  const rows = 13 + ((r() * 4) | 0), cols = 4 + (k % 2), top = y + 130, rh = (h - 220) / rows, cw = (w - m * 2 - 70) / (cols - 1);
  box(g, x + m, top, w - m * 2, rh, PALE);
  g.strokeStyle = "#aab4bb"; g.lineWidth = 1.6;
  for (let i = 0; i <= rows; i++) { g.beginPath(); g.moveTo(x + m, top + i * rh); g.lineTo(x + w - m, top + i * rh); g.stroke(); }
  for (let i = 0; i <= cols; i++) { const lx = i === 0 ? x + m : x + m + 70 + (i - 1) * cw; g.beginPath(); g.moveTo(lx, top); g.lineTo(lx, top + rows * rh); g.stroke(); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const cx = j === 0 ? x + m + 12 : x + m + 82 + (j - 1) * cw, cy = top + i * rh;
    if (i === 0 || j < 2) box(g, cx, cy + rh * 0.38, (j ? cw - 40 : 40) * (0.5 + r() * 0.5), rh * 0.22, i ? SOFT : "#8b979f");
    else if (r() > 0.13) scrawl(g, cx, cy + rh * 0.24, cw - 22, rh * 0.5, r);
  }
  // somebody circled a total and signed it
  g.strokeStyle = PEN; g.lineWidth = 3; g.beginPath(); g.ellipse(x + w - m - cw / 2, top + rows * rh - rh / 2, cw * 0.55, rh * 0.75, -0.06, 0.3, 6.9); g.stroke();
  g.beginPath(); g.moveTo(x + m + 10, y + h - 40); for (let i = 0; i < 9; i++) g.quadraticCurveTo(x + m + 20 + i * 18, y + h - 78 + r() * 50, x + m + 30 + i * 18, y + h - 46 + r() * 12); g.stroke();
}
export const paperRect = (k: number): Rect => [(k % 4) / 4, Math.floor(k / 4) / 2, 1 / 4, 1 / 2];
/** A plain corner of a sheet, for pieces that are only a colour. */
export const BLANK: Rect = [0.004, 0.004, 0.01, 0.01];
export const papers = () => canvas(2048, 1448, (g) => { for (let k = 0; k < 8; k++) report(g, (k % 4) * 512, Math.floor(k / 4) * 724, 512, 724, k); });

/* ---------------------------------------------------------- dashboards, with made-up figures */
type Chart = "bars" | "line" | "split" | "rows" | "ring";
function chart(g: G, kind: Chart, x: number, y: number, w: number, h: number, r: () => number) {
  if (kind === "bars") { const n = 9, bw = w / n; for (let i = 0; i < n; i++) { const v = h * (0.3 + r() * 0.7); box(g, x + i * bw, y + h - v, bw * 0.66, v, i === 6 ? PEN : "#b9c6f1", 2); } }
  if (kind === "line") {
    const p: [number, number][] = Array.from({ length: 12 }, (_, i) => [x + (i / 11) * w, y + h * (0.8 - (i / 11) * 0.5 + (r() - 0.5) * 0.34)]);
    g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.strokeStyle = PEN; g.lineWidth = Math.max(2, h * 0.045); g.lineJoin = "round"; g.stroke();
    g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fillStyle = "rgba(36,70,200,.12)"; g.fill();
  }
  if (kind === "split") { const a = 0.45 + r() * 0.2, b = 0.2 + r() * 0.1, t = h * 0.34, yy = y + h * 0.4; box(g, x, yy, w * a - 4, t, PEN, 3); box(g, x + w * a, yy, w * b - 4, t, "#8ea3ea", 3); box(g, x + w * (a + b), yy, w * (1 - a - b), t, "#d5dcf6", 3); }
  if (kind === "rows") for (let i = 0; i < 4; i++) { const yy = y + (i * h) / 4 + h * 0.06; box(g, x, yy, w, h * 0.12, PALE, 3); box(g, x, yy, w * (0.92 - i * 0.17 - r() * 0.08), h * 0.12, i ? "#8ea3ea" : PEN, 3); }
  if (kind === "ring") { const R = Math.min(w, h) * 0.42; g.lineWidth = R * 0.42; g.strokeStyle = PALE; g.beginPath(); g.arc(x + w / 2, y + h / 2, R, 0, 6.3); g.stroke(); g.strokeStyle = PEN; g.beginPath(); g.arc(x + w / 2, y + h / 2, R, -1.57, -1.57 + 6.28 * (0.55 + r() * 0.35)); g.stroke(); }
}
/** Thirteen cards in rows of four, five and four: one card for each old report. */
export const HR: Rect[] = [4, 5, 4].flatMap((n, row) => Array.from({ length: n }, (_, i): Rect => [i / n, row / 3, 1 / n, 1 / 3]));
const HR_CARDS: [string, string, Chart][] = [
  ["Headcount", "412", "line"], ["Attendance today", "96%", "ring"], ["Overtime hours", "1,280", "bars"], ["On leave", "23", "rows"],
  ["New starters", "9", "bars"], ["Leavers", "4", "line"], ["Late arrivals", "17", "bars"], ["Contracts ending", "11", "rows"], ["Training done", "78%", "ring"],
  ["By department", "6", "rows"], ["Leave balance", "14 days", "split"], ["Permits to renew", "8", "bars"], ["Payroll check", "Matched", "line"],
];
export const hr = () => canvas(2000, 1290, (g) => {
  const r = rng(7);
  HR.forEach(([x, y, w, h], i) => {
    const X = x * 2000, Y = y * 1290, W = w * 2000, H = h * 1290, [t, v, k] = HR_CARDS[i];
    box(g, X, Y, W, H, "#ffffff");
    text(g, t, X + 28, Y + 56, 29, 550, "#4a555d");
    text(g, v, X + 26, Y + 132, 66, 650);
    chart(g, k, X + 28, Y + 176, W - 56, H - 216, r);
  });
});
/** Fourteen finished pages in a five by three grid. The last place is left for work still open. */
export const pageCell = (i: number): Rect => [(i % 5) / 5, Math.floor(i / 5) / 3, 1 / 5, 1 / 3];
export const OPEN: Rect = [0.8, 2 / 3, 0.1, 1 / 3];
export const pages = () => canvas(2400, 1020, (g) => {
  g.save(); g.translate(1920, 680); g.scale(240 / 512, 340 / 724); report(g, 0, 0, 512, 724, 4); g.restore();
  const kinds: Chart[] = ["bars", "line", "rows", "ring", "split"];
  for (let p = 0; p < 14; p++) {
    const r = rng(200 + p), X = (p % 5) * 480, Y = Math.floor(p / 5) * 340;
    box(g, X, Y, 480, 340, "#ffffff");
    box(g, X, Y, 480, 36, PEN); box(g, X + 16, Y + 13, 90 + r() * 70, 10, "#ffffff", 3);
    for (let i = 0; i < 4; i++) { box(g, X + 16 + i * 114, Y + 54, 50, 7, SOFT, 3); box(g, X + 16 + i * 114, Y + 68, 56 + r() * 34, 18, INK, 3); }
    chart(g, kinds[p % 5], X + 16, Y + 110, 270, 96, r);
    chart(g, kinds[(p + 2) % 5], X + 312, Y + 110, 150, 96, r);
    for (let i = 0; i < 5; i++) { box(g, X + 16, Y + 228 + i * 20, 446, 1.5, PALE); box(g, X + 16, Y + 236 + i * 20, 80 + r() * 90, 7, SOFT, 3); box(g, X + 250, Y + 236 + i * 20, 40 + r() * 30, 7, SOFT, 3); box(g, X + 400, Y + 236 + i * 20, 30 + r() * 32, 7, i === 1 ? PEN : "#8b979f", 3); }
  }
});

/* ---------------------------------------------------------- a floor plan: six machines, room for three */
export const plan = () => canvas(1800, 1100, (g) => {
  box(g, 0, 0, 1800, 1100, "#fcfdfd");
  g.strokeStyle = "#e3e8ec"; g.lineWidth = 1.5;
  for (let x = 0; x <= 1800; x += 50) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1100); g.stroke(); }
  for (let y = 0; y <= 1100; y += 50) { g.beginPath(); g.moveTo(0, y); g.lineTo(1800, y); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(70, 70, 1660, 960);
  g.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = 170 + (i % 3) * 370, y = 160 + Math.floor(i / 3) * 290, on = i < 6;
    g.setLineDash(on ? [] : [14, 10]); g.strokeStyle = on ? INK : PEN;
    if (on) box(g, x, y, 220, 120, "#dfe5fa");
    g.strokeRect(x, y, 220, 120); g.strokeRect(x + 18, y + 22, 76, 76);
    g.beginPath(); g.arc(x + 160, y + 60, 34, 0, 6.3); g.stroke();
    text(g, on ? `M${i + 1}` : "Later", x, y - 16, 28, 600, on ? INK : PEN);
    g.setLineDash([]);
    if (on) { g.strokeStyle = "#8b979f"; g.strokeRect(x, y + 142, 370, 24); for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x + 20 + k * 40, y + 142); g.lineTo(x + 20 + k * 40, y + 166); g.stroke(); } }
  }
  g.strokeStyle = INK; g.strokeRect(1330, 140, 330, 520); text(g, "Storage", 1352, 188, 34, 600);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { g.strokeRect(1356 + x * 72, 220 + y * 84, 58, 66); g.beginPath(); g.moveTo(1356 + x * 72, 220 + y * 84); g.lineTo(1414 + x * 72, 286 + y * 84); g.stroke(); }
  g.strokeRect(1330, 720, 330, 230); text(g, "Loading", 1352, 768, 34, 600);
  // the forklift route
  g.strokeStyle = PEN; g.lineWidth = 7; g.setLineDash([26, 18]); g.beginPath(); g.moveTo(1500, 890); g.lineTo(1290, 890); g.lineTo(1290, 400); g.lineTo(1400, 400); g.stroke(); g.beginPath(); g.moveTo(1290, 700); g.lineTo(130, 700); g.stroke(); g.setLineDash([]);
});

/* ---------------------------------------------------------- documents, and an answer that quotes one */
export const CHAT: Rect = [0, 0, 0.625, 1];
export const DOC: Rect = [0.6875, 0, 0.3125, 0.7];
export const chat = () => canvas(1600, 1010, (g) => {
  box(g, 0, 0, 1000, 1010, "#ffffff"); box(g, 0, 0, 1000, 92, INK); text(g, "Customer chat", 44, 60, 36, 600, "#fff");
  const say = (y: number, lines: string[], mine: boolean, src = "") => {
    const w = mine ? 610 : 730, h = 52 + lines.length * 48 + (src ? 48 : 0), x = mine ? 956 - w : 44;
    box(g, x, y, w, h, mine ? PEN : "#edf0f3", 24);
    lines.forEach((l, i) => text(g, l, x + 32, y + 62 + i * 48, 35, 480, mine ? "#fff" : INK));
    if (src) text(g, src, x + 32, y + h - 28, 27, 600, PEN);
  };
  say(140, ["Can I return an opened item?"], true);
  say(272, ["Opened items can be exchanged", "within 7 days, but not refunded."], false, "From: Returns policy");
  say(510, ["Will you open in Riyadh?"], true);
  say(642, ["I don't have that written down,", "so I'm passing you to a person", "on the team."], false);
  const r = rng(12);
  box(g, 1100, 0, 500, 707, "#fdfdfb"); text(g, "Returns policy", 1146, 86, 40, 650);
  for (let i = 0; i < 17; i++) { if (i === 5 || i === 6) box(g, 1140, 126 + i * 32, i === 5 ? 420 : 270, 26, "#cfd9fb"); box(g, 1146, 134 + i * 32, i % 6 === 4 ? 180 : 330 + r() * 80, 10, i === 5 || i === 6 ? "#5a6cb8" : SOFT, 3); }
});

/* ---------------------------------------------------------- the last sheet on the pile */
export const letter = () => canvas(1024, 1448, (g) => {
  box(g, 0, 0, 1024, 1448, "#fdfdfb");
  text(g, "Your project", 96, 190, 78, 650);
  g.strokeStyle = "#cbd3d9"; g.lineWidth = 2.5;
  for (let i = 0; i < 13; i++) { g.beginPath(); g.moveTo(96, 330 + i * 78); g.lineTo(928, 330 + i * 78); g.stroke(); }
});
/** Several pictures side by side in one texture. */
export const row = (imgs: HTMLImageElement[]) => canvas(imgs.length * 640, Math.round((640 * imgs[0].naturalHeight) / imgs[0].naturalWidth), (g) => imgs.forEach((m, i) => g.drawImage(m, i * 640, 0, 640, g.canvas.height)));
