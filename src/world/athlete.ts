/* The athlete from Alpha PT: two poses per exercise, with elbows and knees worked out from the length of the limbs.
   Drawn on any 2D canvas, in a frame of 200 by 190. */
type XY = [number, number];
interface Pose { hip: XY; lean: number; hand: XY; foot: XY }
export interface Move { name: string; reps: [number, number]; kg: number; sets: number; rest: number; works: "arm" | "leg"; load: "hands" | "chest" | "bar"; poses: [Pose, Pose] }
const pose = (hip: XY, lean: number, hand: XY, foot: XY = [102, 174]): Pose => ({ hip, lean, hand, foot });

export const MOVES: Move[] = [
  { name: "Overhead press", reps: [8, 12], kg: 8, sets: 4, rest: 120, works: "arm", load: "hands", poses: [pose([100, 104], 0, [113, 54]), pose([100, 104], 0, [103, 0])] },
  { name: "Goblet squat", reps: [10, 15], kg: 10, sets: 4, rest: 120, works: "leg", load: "chest", poses: [pose([100, 104], 0, [116, 64]), pose([76, 142], 32, [122, 106])] },
  { name: "Pull-up", reps: [3, 8], kg: 0, sets: 3, rest: 150, works: "arm", load: "bar", poses: [pose([100, 116], 0, [110, 12], [82, 176]), pose([96, 78], -4, [110, 12], [78, 136])] },
  { name: "Dumbbell row", reps: [8, 12], kg: 10, sets: 4, rest: 90, works: "arm", load: "hands", poses: [pose([84, 106], 62, [133, 132], [98, 174]), pose([84, 106], 62, [108, 100], [98, 174])] },
];

const mix = (a: number, b: number, k: number) => a + (b - a) * k, mid = (a: XY, b: XY, k: number): XY => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
/** Where a limb bends, and where it ends, when it reaches from a to b. */
function bend(a: XY, b: XY, l1: number, l2: number, side: number): [XY, XY] {
  let dx = b[0] - a[0], dy = b[1] - a[1]; const far = Math.hypot(dx, dy) || 0.01, d = Math.min(far, l1 + l2 - 0.2); dx /= far; dy /= far;
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return [[a[0] + dx * k - dy * h * side, a[1] + dy * k + dx * h * side], [a[0] + dx * d, a[1] + dy * d]];
}

/** One repetition takes 3.6 seconds: up, a short hold, and down again. */
export const repAt = (t: number) => { const p = (t % 3.6) / 3.6, k = p < 0.45 ? p / 0.45 : p < 0.55 ? 1 : p < 0.9 ? 1 - (p - 0.55) / 0.35 : 0; return k * k * (3 - 2 * k); };

export function athlete(g: CanvasRenderingContext2D, move: Move, k: number, hot = "#ff6a42") {
  const [A, B] = move.poses, hip = mid(A.hip, B.hip, k), lean = (mix(A.lean, B.lean, k) * Math.PI) / 180, foot = mid(A.foot, B.foot, k), reach = mid(A.hand, B.hand, k), skin = "#eceae4", back = "#6b7179";
  const neck: XY = [hip[0] + 52 * Math.sin(lean), hip[1] - 52 * Math.cos(lean)], head: XY = [neck[0] + 19 * Math.sin(lean), neck[1] - 19 * Math.cos(lean)];
  /** A limb: thick at one end, thinner at the other. */
  const limb = (c: string, a: XY, b: XY, ra: number, rb: number) => { const turn = Math.atan2(b[1] - a[1], b[0] - a[0]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01, w = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d))); g.fillStyle = c; g.beginPath(); g.arc(a[0], a[1], ra, turn + w, turn - w + Math.PI * 2); g.arc(b[0], b[1], rb, turn - w, turn + w); g.closePath(); g.fill(); };
  const arm = (c: string, from: XY, to: XY) => { const [elbow, hand] = bend(from, to, 27, 26, 1); limb(c, from, elbow, 6.6, 4.8); limb(c, elbow, hand, 5.2, 3.3); limb(c, hand, hand, 4, 4); return hand; };
  const far = (p: XY, x = 5): XY => [p[0] + x, p[1]], [knee, sole] = bend(hip, foot, 36, 36, -1), [knee2, sole2] = bend(far(hip, 3), far(foot), 36, 36, -1), leg = move.works === "leg" ? hot : skin;

  g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(-900, 180, 2000, 700);
  if (move.load === "bar") { g.strokeStyle = "#7d848c"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(40, 12); g.lineTo(170, 12); g.moveTo(164, 12); g.lineTo(164, 178); g.stroke(); }
  limb(back, far(hip, 3), knee2, 8.5, 6); limb(back, knee2, sole2, 6.8, 3.8); limb(back, sole2, [sole2[0] + 9, sole2[1] + 3], 3.6, 2.8); arm(back, far(neck, 4), far(reach));
  limb(leg, hip, knee, 9.5, 6.4); limb(leg, knee, sole, 6.8, 3.8); limb("#fff", sole, [sole[0] + 12, sole[1] + 3], 4.2, 3);
  const chest = mid(neck, hip, 0.16), waist = mid(neck, hip, 0.66); limb(skin, chest, waist, 11.5, 8.4); limb(skin, waist, hip, 8.4, 9.5); limb("#4b5159", hip, mid(hip, knee, 0.45), 10.4, 9); limb(skin, neck, head, 5.5, 4.5);
  g.save(); g.translate(head[0], head[1]); g.rotate(lean); g.fillStyle = skin; g.beginPath(); g.ellipse(0, 0, 9, 11, 0, 0, 7); g.fill(); g.fillStyle = "#565d66"; g.fill(new Path2D("M-9.6 3C-12-8-6-13.4 1-13C7-13 10-9 9-5C4-7-1-6-3-1C-4 2-6 4-9.6 3Z")); g.restore();
  const [, hand] = bend(neck, reach, 27, 26, 1);
  if (move.load !== "bar") { g.save(); g.translate(hand[0] + (move.load === "chest" ? 4 : 0), hand[1]); if (move.load === "chest") g.rotate(Math.PI / 2); g.fillStyle = "#8d949c"; g.fillRect(-8, -2, 16, 4); g.fillStyle = "#c5cad0"; for (const x of [-15, 6]) { g.beginPath(); g.roundRect(x, -8, 9, 16, 3); g.fill(); } g.restore(); }
  arm(move.works === "arm" ? hot : skin, neck, reach);
}
