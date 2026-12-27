import { file } from "../data";
import { MOVES } from "./athlete";
import { rng } from "./random";

/* What the wall of screens plays. Every show is drawn on one long canvas, 4096 by 1017, and cut up between the screens.
   Shows with steps change only the screens inside `area`, which turn over like a departure board. */
export const TW = 4096, TH = 1017;
type G = CanvasRenderingContext2D;
type Area = [number, number, number, number];
export interface Show {
  id: string; steps: number; every: number; lamp: number;
  draw(g: G, step: number, tall: boolean): void;
  area?(step: number, tall: boolean): Area;
}

const wanted = ["ideal-open", "ideal-hero", "ideal-frame", "marwi-dusk", "marwi-camp", "marwi-house"];
export const pics: Record<string, CanvasImageSource> = {};
/** Fetch the pictures. `done` runs after each one, so the wall can be painted again. */
export const fetchPics = (done: (name: string, im: HTMLImageElement) => void) => Promise.all(wanted.map((k) => new Promise<void>((ok) => { const im = new Image(); im.src = file(`/media/${k}.webp`); im.decode().then(() => { pics[k] = im; done(k, im); }).catch(() => {}).finally(ok); })));

const font = (g: G, px: number, w = 700, wide = false) => { g.font = `${w} ${px}px 'Mona Sans Variable'`; g.fontStretch = wide ? "expanded" : "normal"; g.letterSpacing = px > 60 ? `${-px * 0.03}px` : "0px"; };
const box = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** Part of a picture [x, y, w, h] fills the frame. */
const crop = (g: G, k: string, [a, b, c, d]: number[], x: number, y: number, w: number, h: number) => { const im = pics[k]; if (!im) { g.fillStyle = "#24262b"; g.fillRect(x, y, w, h); return; } const s = Math.max(w / c, h / d), u = w / s, v = h / s; g.drawImage(im, a + (c - u) / 2, b + (d - v) / 2, u, v, x, y, w, h); };
/** Pale pictures vanish on a bright wall. Laying them over themselves brings the drawing back. */
const deepen = (g: G, times: number, draw: () => void) => { draw(); g.globalCompositeOperation = "multiply"; for (let i = 0; i < times; i++) draw(); g.globalCompositeOperation = "source-over"; };

/* ---------- drivechat: a question, the page that answers it, or a person ---------- */
const TALK = [
  { q: ["Do you deliver", "on Fridays?"], a: ["Yes, from 4 pm", "to 10 pm."], doc: 0 },
  { q: ["Can I return an", "opened item?"], a: ["You can exchange it", "within 7 days."], doc: 1 },
  { q: ["Will you open", "in Riyadh?"], a: ["That isn't written down.", "I'll call a person."], doc: -1 },
];
const chat: Show = {
  id: "drivechat", steps: 6, every: 2.6, lamp: 0x9fe0c4,
  area: (_, tall) => (tall ? [1500, 2600, 0, TH] : [1560, 3560, 0, TH]),
  draw(g, step, tall) {
    const { q, a, doc } = TALK[Math.floor(step / 2) % 3], answered = step % 2 === 1; g.fillStyle = "#0c2a22"; g.fillRect(0, 0, TW, TH);
    const names = ["Delivery hours", "Returns policy", "Price list"];
    if (!tall) names.forEach((n, i) => { const on = answered && i === doc, x = 1600 + (on ? 44 : 0), y = 66 + i * 304; box(g, x, y, 500, 276, 22, on ? "#ffd84d" : "#f2f4ee"); g.fillStyle = "#14231d"; font(g, 58, 680); g.fillText(n, x + 34, y + 88); g.fillStyle = on ? "rgba(20,35,29,.72)" : "rgba(20,35,29,.28)"; for (let k = 0; k < 4; k++) g.fillRect(x + 36, y + 128 + k * 32, 420 - ((k * 97 + i * 60) % 180), 13); });
    const size = tall ? 84 : 112, line = size * 1.1, say = (t: string[], y: number, right: boolean, tone: string, ink: string) => { font(g, size, 660); const w = Math.max(...t.map((l) => g.measureText(l).width)) + size * 1.1, h = t.length * line + size * 0.75, end = tall ? 2560 : 3500, x = right ? end - w : tall ? 1536 : 2200; box(g, x, y, w, h, 56, tone); g.fillStyle = ink; t.forEach((l, i) => g.fillText(l, x + size * 0.55, y + size * 1.17 + i * line)); };
    say(q, 70, true, "#f2f4ee", "#14231d");
    if (answered) say(a, tall ? 420 : 540, false, doc < 0 ? "#ff6a3d" : "#1fb27c", doc < 0 ? "#1c0d06" : "#04140e");
    else { const y = tall ? 460 : 610, x = tall ? 1536 : 2200; box(g, x, y, 330, 170, 56, "#184638"); for (let i = 0; i < 3; i++) { g.fillStyle = "#8fd6ba"; g.beginPath(); g.arc(x + 95 + i * 70, y + 85, 19, 0, 7); g.fill(); } }
  },
};

/* ---------- Ideal Home: six rows of screens, six stages of a building ---------- */
const home: Show = {
  id: "ideal-home", steps: 1, every: 0, lamp: 0xffe2bd,
  draw(g, _, tall) {
    g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, TW, TH);
    if (tall) { deepen(g, 2, () => crop(g, "ideal-open", [80, 90, 760, 640], 1420, 0, 1260, TH)); return; }
    crop(g, "ideal-hero", [140, 60, 460, 470], 1560, 0, 1010, TH); deepen(g, 2, () => { crop(g, "ideal-open", [90, 80, 720, 600], 2570, 0, 1200, TH); crop(g, "ideal-frame", [120, 110, 560, 640], 3770, 0, 326, TH); });
    g.fillStyle = "#1d1b17"; for (const x of [2570, 3770]) g.fillRect(x - 4, 0, 8, TH);
  },
};

/* ---------- the see-through villa: four systems, one lit at a time ---------- */
const HOT = "#ff5638", COLD = "#46a6ff", SUN = "#ffb52e", DRAIN = "#3bd07f";
const RUNS: { name: string; c: string[]; p: [string, number[][]][] }[] = [
  { name: "Hot and cold supply", c: [HOT, COLD], p: [[COLD, [[1500, 800], [1500, 700], [1860, 700], [1860, 610]]], [COLD, [[1860, 700], [2560, 700], [2560, 610]]], [COLD, [[2560, 700], [3330, 700], [3330, 400], [3160, 400], [3160, 330]]], [HOT, [[2140, 200], [2140, 664], [1930, 664], [1930, 610]]], [HOT, [[2140, 664], [2640, 664], [2640, 610]]], [HOT, [[2140, 360], [2900, 360], [2900, 330]]]] },
  { name: "Rooftop heater line", c: [SUN], p: [[SUN, [[2140, 200], [2140, 120], [2420, 120], [2420, 86]]], [SUN, [[2500, 86], [2500, 150], [2210, 150], [2210, 200]]]] },
  { name: "Main supply", c: [COLD], p: [[COLD, [[1180, 880], [1500, 880], [1500, 800]]], [COLD, [[1500, 880], [3600, 880], [3600, 640]]]] },
  { name: "Under-slab drainage", c: [DRAIN], p: [[DRAIN, [[1960, 620], [1960, 806], [2700, 826]]], [DRAIN, [[2700, 620], [2700, 826], [3420, 846], [3900, 960]]], [DRAIN, [[3220, 340], [3220, 846]]]] },
];
const pipes: Show = {
  id: "pipes", steps: 4, every: 2.8, lamp: 0x8fc2ff,
  draw(g, step, tall) {
    g.fillStyle = "#0b1420"; g.fillRect(0, 0, TW, TH); g.save(); if (tall) { g.translate(1500, 90); g.scale(0.52, 0.86); g.translate(-1560, 0); }
    g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#dfe8f2"; g.fillStyle = "rgba(160,190,225,.09)";
    // the house, cut in half
    g.fillRect(1700, 210, 1760, 550); g.lineWidth = 9; g.strokeRect(1700, 210, 1760, 550); g.beginPath(); g.moveTo(1700, 385); g.lineTo(3460, 385); g.moveTo(2330, 385); g.lineTo(2330, 760); g.moveTo(2980, 210); g.lineTo(2980, 385); g.moveTo(2820, 385); g.lineTo(2820, 760); g.moveTo(1640, 210); g.lineTo(3520, 210); g.stroke();
    g.fillStyle = "#22344a"; g.fillRect(1100, 760, 2996, 26); g.lineWidth = 4; g.strokeStyle = "rgba(223,232,242,.55)"; g.beginPath(); for (let i = 0; i < 9; i++) { g.moveTo(2360 + i * 46, 760 - i * 41); g.lineTo(2406 + i * 46, 760 - i * 41); g.lineTo(2406 + i * 46, 719 - i * 41); } for (const [x, y, w, h] of [[2060, 90, 210, 110], [2380, 40, 260, 42], [1840, 560, 170, 50], [2540, 560, 190, 50], [2880, 290, 90, 40], [3120, 270, 190, 60], [3060, 480, 260, 280], [1760, 260, 230, 90], [3540, 560, 150, 80]]) g.rect(x, y, w, h); g.stroke();
    const run = (c: string, pts: number[][], on: boolean) => { const path = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.arcTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 26); g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); }; g.strokeStyle = c; g.globalAlpha = on ? 1 : 0.24; if (on) { g.save(); g.globalAlpha = 0.28; g.lineWidth = 58; path(); g.stroke(); g.restore(); } g.lineWidth = on ? 24 : 15; path(); g.stroke(); if (on) { g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 5; path(); g.stroke(); } g.globalAlpha = 1; };
    RUNS.forEach((r, i) => { if (i !== step) r.p.forEach(([c, p]) => run(c, p, false)); }); RUNS[step].p.forEach(([c, p]) => run(c, p, true)); g.restore();
    const at = tall ? 1530 : 2560; RUNS[step].c.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(at + 24 + i * 40, tall ? 950 : 950, 24, 0, 7); g.fill(); }); g.fillStyle = "#fff"; font(g, tall ? 72 : 84, 640); g.fillText(RUNS[step].name, at + 40 + RUNS[step].c.length * 40, 978);
  },
};

/* ---------- the indicator: one chart, 22 metres long ---------- */
export const PRICE = (() => { const r = rng(23), o: { a: number; b: number; h: number; l: number }[] = []; let p = 46, drift = 0; for (let i = 0; i < 44; i++) { if (i % 9 === 0) drift = (r() - 0.46) * 3; const a = p; let b = a + drift + (r() - 0.5) * 6 + (r() > 0.9 ? (r() - 0.45) * 22 : 0); b = Math.min(96, Math.max(6, b)); o.push({ a, b, h: Math.max(a, b) + r() * 3, l: Math.min(a, b) - r() * 3 }); p = b; } const lo = Math.min(...o.map((c) => c.l)), k = 92 / (Math.max(...o.map((c) => c.h)) - lo); for (const c of o) { c.a = 4 + (c.a - lo) * k; c.b = 4 + (c.b - lo) * k; c.h = 4 + (c.h - lo) * k; c.l = 4 + (c.l - lo) * k; } return o; })();
const chart: Show = {
  id: "indicator", steps: 1, every: 0, lamp: 0xffa37d,
  draw(g, _, tall) {
    g.fillStyle = "#0d1016"; g.fillRect(0, 0, TW, TH); const w = TW / PRICE.length, y = (v: number) => TH - 60 - (v / 100) * (TH - 130); g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 3; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(0, (i * TH) / 7); g.lineTo(TW, (i * TH) / 7); g.stroke(); }
    // gaps: candle one and candle three don't overlap
    PRICE.forEach((c, i) => { const a = PRICE[i - 2]; if (!a) return; const up = c.l > a.h, dn = c.h < a.l; if (!up && !dn) return; const top = up ? c.l : a.l, low = up ? a.h : c.h; if (top - low < 2.2) return; let e = i + 1; while (e < PRICE.length && e < i + 16 && !(up ? PRICE[e].l <= low : PRICE[e].h >= top)) e++; g.fillStyle = "rgba(72,112,255,.5)"; g.fillRect((i - 1) * w, y(top), (e - i + 1) * w, y(low) - y(top)); });
    PRICE.forEach((c, i) => { const x = i * w + w / 2, up = c.b >= c.a; g.fillStyle = up ? "#f3f1ec" : "#ff5a2a"; g.fillRect(x - 5, y(c.h), 10, y(c.l) - y(c.h)); g.fillRect(x - w * 0.36, y(Math.max(c.a, c.b)), w * 0.72, Math.max(6, Math.abs(y(c.a) - y(c.b)))); });
    // how much was traded, along the floor
    PRICE.forEach((c, i) => { const v = 40 + Math.min(1, Math.abs(c.a - c.b) / 16) * 150 + ((i * 53) % 37); g.fillStyle = c.b >= c.a ? "rgba(243,241,236,.3)" : "rgba(255,90,42,.38)"; g.fillRect(i * w + w * 0.14, TH - v, w * 0.72, v); });
    // highs and lows it finds by itself
    PRICE.forEach((c, i) => { const near = PRICE.slice(Math.max(0, i - 5), i + 6); if (i < 5 || i > PRICE.length - 6) return; const x = i * w + w / 2, hi = near.every((n) => n.h <= c.h), lo = near.every((n) => n.l >= c.l); if (!hi && !lo) return; const v = hi ? y(c.h) - 22 : y(c.l) + 22, d = hi ? -1 : 1; g.fillStyle = "#ffd84d"; g.beginPath(); g.moveTo(x, v); g.lineTo(x - 22, v + d * 36); g.lineTo(x + 22, v + d * 36); g.fill(); }); void tall;
  },
};

/* ---------- Branchboard: one picture, wired into its variations ---------- */
const scene = (g: G, x: number, y: number, w: number, h: number, night: boolean) => {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 26); g.clip(); const f = g.createLinearGradient(0, y, 0, y + h * 0.7); (night ? ["#1b1247", "#4b2f8f", "#8f6bd1"] : ["#f0543a", "#ff8a4c", "#ffc27a"]).forEach((c, i) => f.addColorStop(i / 2, c)); g.fillStyle = f; g.fillRect(x, y, w, h);
  g.fillStyle = night ? "#f4ecff" : "#fff0c2"; g.beginPath(); g.arc(x + w * 0.52, y + h * 0.4, h * 0.17, 0, 7); g.fill(); const r = rng(5);
  for (let l = 0; l < 3; l++) { g.fillStyle = (night ? ["#4a2f86", "#2c1b60", "#170d3b"] : ["#d5523f", "#a53a45", "#64233c"])[l]; g.beginPath(); g.moveTo(x, y + h); for (let i = 0; i <= 14; i++) g.lineTo(x + (i / 14) * w, y + h * (0.5 + l * 0.08 + r() * 0.12 + (l === 2 ? 0.12 * Math.sin((i / 14) * Math.PI) : 0))); g.lineTo(x + w, y + h); g.fill(); }
  g.fillStyle = night ? "#2a1a63" : "#e2654a"; g.fillRect(x, y + h * 0.8, w, h * 0.2); g.fillStyle = night ? "rgba(244,236,255,.5)" : "rgba(255,240,194,.65)"; for (let i = 0; i < 7; i++) g.fillRect(x + w * (0.52 - 0.02 * (7 - i)), y + h * (0.82 + i * 0.024), w * 0.04 * (7 - i), h * 0.008);
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x + w * 0.3, y + h * 0.66); g.lineTo(x + w * 0.3, y + h * 0.86); g.lineTo(x + w * 0.37, y + h * 0.86); g.fill(); g.restore();
};
const branch: Show = {
  id: "branchboard", steps: 1, every: 0, lamp: 0xd9ffe9,
  draw(g, _, tall) {
    g.fillStyle = "#dfeae4"; g.fillRect(0, 0, TW, TH); g.fillStyle = "rgba(20,40,30,.16)"; for (let i = 0; i < 74; i++) for (let j = 0; j < 19; j++) g.fillRect(i * 56 + 10, j * 56 + 8, 6, 6);
    const card = (x: number, y: number, w: number, title: string, night: boolean, play = false) => { const h = w * 0.68; g.save(); g.shadowColor = "rgba(20,45,34,.28)"; g.shadowBlur = 40; g.shadowOffsetY = 18; box(g, x, y, w, h, 34, "#fff"); g.restore(); font(g, 42, 660); g.fillStyle = "#15211b"; g.fillText(title, x + 28, y + 58); scene(g, x + 20, y + 84, w - 40, h - 104, night); if (play) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x + w / 2, y + h * 0.56, 58, 0, 7); g.fill(); g.fillStyle = "#15211b"; g.beginPath(); g.moveTo(x + w / 2 - 18, y + h * 0.56 - 28); g.lineTo(x + w / 2 + 32, y + h * 0.56); g.lineTo(x + w / 2 - 18, y + h * 0.56 + 28); g.fill(); } };
    const wire = (x0: number, y0: number, x1: number, y1: number, c: string) => { const m = (x0 + x1) / 2; g.lineWidth = 13; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(m, y0, m, y1, x1, y1); g.stroke(); for (const [x, y] of [[x0, y0], [x1, y1]]) { g.fillStyle = "#fff"; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.stroke(); } };
    if (tall) { wire(2048, 470, 2048, 560, "#15211b"); card(1560, 20, 660, "Your photo", false); card(1880, 540, 660, "At night", true); return; }
    wire(2270, 480, 2520, 260, "#15211b"); wire(2270, 530, 2520, 740, "#8b6cf0"); wire(3150, 260, 3330, 480, "#15211b"); card(1610, 250, 660, "Your photo", false); card(2520, 40, 630, "At night", true); card(2520, 520, 630, "Slow drift", false, true); card(3330, 270, 620, "Night, moving", true, true);
  },
};

/* ---------- Alpha PT: the athlete moves by himself, the panel beside him logs a set and starts the rest ---------- */
/** Where the athlete stands on the wall, in pixels: left, right. */
export const COURT = (tall: boolean): [number, number] => (tall ? [1540, 2556] : [1590, 2590]);
const alpha: Show = {
  id: "alpha", steps: MOVES.length * 2, every: 3.4, lamp: 0xff7a50,
  area: () => [2640, TW, 0, TH],
  draw(g, step, tall) {
    g.fillStyle = "#191c20"; g.fillRect(0, 0, TW, TH); if (tall) return;
    const m = MOVES[step >> 1], done = step % 2 === 1, set = 1 + ((step >> 1) % 3), x = 2700; g.save(); g.translate(2640, 90); g.scale(0.84, 0.84); g.translate(-2700, 0); font(g, 128, 740); g.fillStyle = "#fff"; g.fillText(m.name, x, 158);
    for (let i = 0; i < m.sets; i++) box(g, x + i * 296, 214, 272, 30, 15, i < set - 1 + (done ? 1 : 0) ? "#fff" : i === set - 1 ? "#ff6a42" : "#41464d");
    font(g, 350, 780, true); g.fillStyle = done ? "#ff6a42" : "#fff"; g.fillText(done ? `${Math.floor(m.rest / 60)}:${String(m.rest % 60).padStart(2, "0")}` : m.kg ? `${m.kg} kg` : `${m.reps[1]} reps`, x - 12, 566);
    font(g, 66, 560); g.fillStyle = "#c3c7cc"; g.fillText(done ? `Rest, then set ${Math.min(m.sets, set + 1)} of ${m.sets}` : `Set ${set} of ${m.sets}, ${m.reps[0]} to ${m.reps[1]} reps`, x, 674);
    [["3+", "#ffc3b1", "#210c04"], ["2", "#ff9b7e", "#210c04"], ["1", "#ff6a42", "#210c04"], ["0", "#b93215", "#fff"]].forEach(([n, tone, ink], i) => { g.globalAlpha = done && i !== 1 ? 0.25 : 1; box(g, x + i * 296, 760, 272, 200, 34, tone); g.fillStyle = ink; font(g, 130, 760); g.textAlign = "center"; g.fillText(n, x + i * 296 + 136, 906); g.textAlign = "left"; g.globalAlpha = 1; }); g.restore();
  },
};

/* ---------- MARWI: a hall of films, one of them playing ---------- */
const marwi: Show = {
  id: "marwi", steps: 1, every: 0, lamp: 0xff9a4a,
  draw(g, _, tall) { const w = TW / 7; g.fillStyle = "#120b14"; g.fillRect(0, 0, TW, TH); ["camp", "house", "dusk", "camp", "house", "dusk", "camp"].forEach((k, i) => { if (tall) { if (i === 3) crop(g, "marwi-dusk", [0, 0, 720, 1280], TW / 2 - 300, 0, 600, TH); return; } crop(g, `marwi-${k}`, [20, 0, 680, 1280], i * w + 4, 0, w - 8, TH); }); },
};
/** Where the moving film plays, as a share of the wall: left, right. */
export const FILM = (tall: boolean): [number, number] => (tall ? [(TW / 2 - 300) / TW, (TW / 2 + 300) / TW] : [4 / 7 + 0.001, 5 / 7 - 0.001]);

/** Nothing of its own: every screen shows its dull report, around whatever the wall was already playing. */
const reports: Show = { id: "reports", steps: 1, every: 0, lamp: 0xffd2a0, draw(g) { g.clearRect(0, 0, TW, TH); } };
export const SHOWS = [reports, chat, home, pipes, chart, branch, alpha, marwi];
