import * as THREE from "three";
import { Studio, damp, type Tick } from "./studio";
import { sheet } from "./sheet";
import { plant, type Plant } from "./plant";
import { INSIDE, room } from "./room";
import type { Place } from "./studio";

/* One journey through three worlds. The sheet builds the factory, a blue line turns the rough blocks into the finished
   model, and at night the factory becomes a picture on the control room's wall. At the end the sheet is empty again. */
type Ground = "sheet" | "plant" | "room";
const quiet = () => new Promise<void>((ok) => { if ("requestIdleCallback" in window) requestIdleCallback(() => ok(), { timeout: 400 }); else setTimeout(ok, 30); });
const SCAN = [3.74, 3.9], FADE = [INSIDE - 0.06, INSIDE + 0.02];
/** The page about me covers the view from this stop on. Behind it the sheet is wiped clean. */
export const COVER = 14;

export class World {
  /** The stop whose project page is open: 1 brings the camera a little closer. */
  focus = 0;
  private studio: Studio; private sheet!: Place; private plant!: Plant; private room!: Place;
  private s = -1; private at = -1; private then = 0; private near = 0; private slow = 0; private gone = false; private odd = 0; private shot = false; private live = false; private ground: Ground = "sheet";
  private pointer = new THREE.Vector2(); private w = 1; private h = 1;

  constructor(canvas: HTMLCanvasElement, private still: boolean, private onFail: () => void) { this.studio = new Studio(canvas); }

  /** Which worlds the picture at a stop is made of. */
  private needs(s: number) { const o: Ground[] = []; if (s < SCAN[1] || s >= COVER) o.push("sheet"); if (s > 3 && s < 6.6) o.push("plant"); if (s >= FADE[0] && s < COVER) o.push("room"); return o; }

  /** Build all three worlds, the one the visitor is looking at first. The page shows a picture until then, so no pause is seen later. */
  async build(w: number, h: number, s: number) {
    this.w = w; this.h = h; this.studio.size(w, h);
    const first = this.needs(s), all: Ground[] = [...first, ...(["sheet", "plant", "room"] as const).filter((k) => !first.includes(k))];
    await this.studio.effects(); for (const k of all) { await quiet(); if (this.gone) return; await this.make(k); }
  }
  /** Build one world and draw it once out of sight, so nothing stutters when it first appears. */
  private async make(k: Ground) {
    const { shots } = this.studio, p: Place = k === "plant" ? (this.plant = plant(this.studio)) : k === "sheet" ? (this.sheet = sheet(this.studio, (o) => this.plant.view(o))) : (this.room = room(this.studio, shots[0].texture)); p.size(this.w, this.h);
    await quiet(); await this.studio.ready(p.scene, p.cam); if (this.gone) return;
    p.size(this.w, this.h); p.frame(this.tick({ sheet: 0, plant: 5, room: 6 }[k], 1, 0.016)); this.studio.render(p.scene, p.cam, 1, shots[1]);
  }
  size(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.studio.size(w, h); for (const p of [this.plant, this.sheet, this.room]) p?.size(w, h); this.shot = false; if (this.at >= 0) this.draw(this.at, this.then, 0); }
  point(x: number, y: number, live = true) { if (live) this.pointer.set(x, y); this.live = live; }
  tap() { this[this.ground]?.tap(); }
  /** What the pointer is on, and whether the words need to be light. */
  get tip() { return this.ground === "plant" ? this.plant.tip() : null; }
  get dark() { return this.ground === "plant" && this.plant.dark; }

  private tick(s: number, t: number, dt: number, dry = false): Tick { return { s, t, dt, pointer: this.pointer, live: this.live, still: this.still, focus: this.near, dry }; }

  /** Draw the page at `goal`. `calm`: nobody is touching anything, so fewer frames will do. */
  render(goal: number, t: number, calm = false) {
    const raw = Math.max(0.001, t - this.then), dt = Math.min(0.05, raw); this.then = t;
    // with reduced motion there is no flying about: each stop is a still view
    if (this.still) this.s = Math.round(goal); else if (this.s < 0 || Math.abs(goal - this.s) > 2.5) this.s = goal; else this.s = damp(this.s, goal, 7, dt);
    if (goal > 3.2) this.room?.wake?.(); const at = goal > COVER - 0.005 ? COVER + 1 : Math.min(this.s, COVER - 0.01);
    // before drawing, because a change of size wipes the picture
    const { ratio } = this.studio; if (calm) this.studio.climb(); else if (raw < 1 && !this.studio.pace(raw) && !import.meta.env.DEV) { this.onFail(); return; } if (ratio !== this.studio.ratio) this.shot = false;
    this.near = this.still ? this.focus : damp(this.near, this.focus, 3, dt); this.at = at; this.draw(at, t, dt);
    // without a graphics card the drawing would lock up the page, so pictures take over
    this.slow = raw > 0.35 ? this.slow + 1 : 0; if (this.slow > 5 && !import.meta.env.DEV) this.onFail();
  }
  private paint(p: Place, k: Tick, to: THREE.WebGLRenderTarget | null) { p.frame(k); if (!k.dry) this.studio.render(p.scene, p.cam, k.t, to); }
  draw(s: number, t: number, dt: number, dry = false) {
    const k = this.tick(s, t, dt, dry), { studio } = this, [a, b] = studio.shots;
    if (s < SCAN[0] || s >= COVER) { this.ground = "sheet"; this.paint(this.sheet, k, null); }
    else if (s < SCAN[1]) { this.ground = "plant"; this.paint(this.sheet, k, a); this.paint(this.plant, k, b); const x = -21 + ((s - SCAN[0]) / (SCAN[1] - SCAN[0])) * 42; if (!dry) studio.blend(0, { cam: this.plant.cam, from: V1.set(x, 0, -9), to: V2.set(x, 0, 13) }); this.shot = false; }
    else if (s < FADE[0]) { this.ground = "plant"; this.paint(this.plant, k, null); this.shot = false; }
    else {
      this.ground = "room"; const fresh = s < 6.5 && (s < FADE[1] || !this.shot || ++this.odd % 3 === 0) && !(this.still && this.shot);
      // the factory keeps running on the wall
      if (fresh) { this.paint(this.plant, { ...k, s: Math.min(s, INSIDE + 0.1), live: false, focus: 0, dt: s < FADE[1] ? dt : dt * 3 }, a); if (!dry) this.shot = true; }
      if (s < FADE[1]) { this.paint(this.room, k, b); if (!dry) studio.blend((s - FADE[0]) / (FADE[1] - FADE[0])); } else this.paint(this.room, k, null);
    }
  }
  dispose() { this.gone = true; this.room?.end?.(); this.studio.gl.dispose(); this.studio.gl.forceContextLoss(); }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
