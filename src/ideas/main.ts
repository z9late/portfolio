import "@fontsource-variable/outfit";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/mona-sans/wdth.css";
import "./ideas.css";
import * as THREE from "three";
import { Studio, damp, type Idea, type MakeIdea } from "./studio";

const IDEAS: { id: string; name: string; hint: string; h2: string; say: string; load: () => Promise<MakeIdea> }[] = [
  { id: "steel", name: "Steel", hint: "Move to tilt the table. Click to shake it.", h2: "122 reports, one page", say: "Every ball is a report that somebody filled in by hand. The letters sink, the balls find their lanes, and the page builds itself.", load: () => import("./balls").then((m) => m.balls) },
  { id: "instrument", name: "Instrument", hint: "Move to turn the rings.", h2: "122 reports, one reading", say: "Rings that turned every way fall into one plane. The 122 marks on the rim rise to their values, one for each report.", load: () => import("./rings").then((m) => m.rings) },
  { id: "glass", name: "Glass", hint: "Move the light. Bring it back to read the name.", h2: "122 pieces, one picture", say: "Alone, each piece of glass says nothing. Put the light in the right place and 122 reports become one clear page.", load: () => import("./glass").then((m) => m.glass) },
];
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const canvas = $<HTMLCanvasElement>("#stage"), nav = $("nav"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const which = Math.max(0, IDEAS.findIndex((i) => i.id === new URLSearchParams(location.search).get("idea"))), now = IDEAS[which];
document.documentElement.dataset.idea = now.id;
$(".hint").textContent = now.hint; $("h2").textContent = now.h2; $(".say").textContent = now.say;
nav.innerHTML = IDEAS.map((i, n) => `<a href="?idea=${i.id}"${i === now ? ' aria-current="page"' : ""}><b>${n + 1}</b> ${i.name}</a>`).join("");
$(".btn").addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: document.documentElement.scrollHeight, behavior: still ? "auto" : "smooth" }); });

const pointer = new THREE.Vector2(); let live = false, p = 0, then = 0, idea: Idea, studio: Studio, born = 0;
const goal = () => Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
const point = (x: number, y: number) => { pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); live = true; };
const draw = (t: number, dt: number) => { document.documentElement.style.setProperty("--p", p.toFixed(3)); idea.frame({ p, t, dt, pointer, live, still }); studio.look.fade = still ? 0 : Math.max(0, 1 - born / 1.2); studio.render(idea.scene, idea.cam, t); };
const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; studio.size(w, h); idea.size(w, h); };

try {
  await Promise.all(["800 40px 'Outfit Variable'", "500 40px 'Bodoni Moda Variable'", "700 40px 'Mona Sans Variable'"].map((f) => document.fonts.load(f)));
  const make = await now.load(); studio = new Studio(canvas); idea = make(studio); size();
  addEventListener("resize", size);
  addEventListener("pointermove", (e) => { point(e.clientX, e.clientY); document.body.classList.add("moved"); }, { passive: true });
  addEventListener("touchmove", (e) => point(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener("touchend", () => { live = false; });
  document.documentElement.addEventListener("pointerleave", () => { live = false; });
  addEventListener("click", (e) => { if (!(e.target as HTMLElement).closest("a")) { point(e.clientX, e.clientY); idea.tap?.(); } });
  let slow = 0;
  const loop = (ms: number) => {
    const raw = (ms - then) / 1000, dt = Math.min(0.05, Math.max(0.001, raw)); then = ms; born += dt;
    p = still ? goal() : damp(p, goal(), 5, dt); draw(ms / 1000, dt);
    if (raw < 1) studio.pace(raw);
    // without a graphics card the drawing would lock up the page, so it stops on a still picture
    slow = raw > 0.35 ? slow + 1 : 0; if (slow > 14 && !import.meta.env.DEV) { document.documentElement.classList.add("ready"); return; }
    document.documentElement.classList.add("ready"); raf = requestAnimationFrame(loop);
  };
  let raf = requestAnimationFrame(loop);
  if (import.meta.env.DEV) Object.assign(window, { hold: () => cancelAnimationFrame(raf), studio, idea, shoot: (at: number, seconds: number, x?: number, y?: number) => { born = 9; if (x !== undefined && y !== undefined) { pointer.set(x, y); live = true; } let t = 10; const run = (q: number, s: number) => { for (let i = 0; i < s * 30; i++) { t += 1 / 30; p = q; idea.frame({ p, t, dt: 1 / 30, pointer, live, still, dry: true }); } }; run(0, seconds); if (at > 0) for (let q = 0; q <= at; q += 0.02) run(q, 0.07); run(at, 1.2); p = at; draw(t, 1 / 30); } });
} catch (e) { console.warn("3D is off:", e); document.documentElement.classList.add("ready", "flat"); }
