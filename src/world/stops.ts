import type { Hour } from "./sky";

type P = [number, number, number];
/** Where the camera stands at each stop. Positions are in the site's own frame: the camera looks towards -z. */
export interface Stop {
  site: Site; hour: Hour;
  /** Sun: degrees round from straight ahead (90 is the right), then degrees above the horizon. */
  sun: [number, number];
  eye: P; at: P; fov: number;
  /** How far the camera slides as you scroll through. */
  drift: P;
  /** For upright screens: stand this many times further away. */
  back?: number;
  /** ... and look this much lower, so the work clears the words. */
  low?: number;
}
export type Site = "field" | "plant" | "chat" | "home" | "store" | "pipes" | "candles" | "branch" | "gym" | "cinema";
export const SITES: Site[] = ["field", "plant", "chat", "home", "store", "pipes", "candles", "branch", "gym", "cinema"];

export const STOPS: Stop[] = [
  { site: "field", hour: "first", sun: [27, 8], eye: [-4, 10, 66], at: [0, 8.6, 0], fov: 38, drift: [3, 2, -9], back: 1.45, low: -2.4 },
  { site: "field", hour: "early", sun: [62, 15], eye: [-13, 5.2, 41], at: [0, 5.5, 4], fov: 42, drift: [5, .6, -5], back: 1.35, low: 0 },
  { site: "field", hour: "early", sun: [118, 21], eye: [-1.5, 6.6, 47], at: [0, 6.2, 22], fov: 38, drift: [2, .2, -2], back: 2.0, low: 1 },
  { site: "field", hour: "morning", sun: [70, 27], eye: [-1.6, 7.4, 63], at: [-.8, 10, 18], fov: 44, drift: [1.5, .4, -3], back: 1.6, low: 1.5 },
  { site: "plant", hour: "morning", sun: [108, 30], eye: [-9, 18, 33], at: [.8, .6, 0], fov: 38, drift: [5, -1, -3], back: 1.75, low: 1 },
  { site: "chat", hour: "late", sun: [128, 17], eye: [-3, 3.4, 30], at: [-1, 4.9, 0], fov: 46, drift: [6, .3, -3], back: 1.95, low: 1 },
  { site: "home", hour: "late", sun: [112, 21], eye: [-15, 5.4, 22], at: [0, 3.7, 0], fov: 38, drift: [5, .5, -2], back: 1.45, low: -1 },
  { site: "store", hour: "gold", sun: [98, 15], eye: [-3, 2, 19], at: [0, 4.6, 0], fov: 44, drift: [3, .5, -2.5], back: 1.75, low: 0.3 },
  { site: "pipes", hour: "gold", sun: [104, 17], eye: [-6, 3.4, 23], at: [.6, 4.2, -2], fov: 47, drift: [4, .6, -3], back: 1.9, low: 0.5 },
  { site: "candles", hour: "ember", sun: [20, 8], eye: [-13, 2.6, 25], at: [1, 6.6, 0], fov: 50, drift: [8, .4, -2], back: 1.5, low: 0.5 },
  { site: "branch", hour: "dusk", sun: [30, 8], eye: [-4, 4.2, 23], at: [0, 4.8, 0], fov: 42, drift: [4, .4, -3], back: 1.95, low: 0.8 },
  { site: "gym", hour: "blue", sun: [122, 30], eye: [-6, 2.8, 17], at: [0, 2.7, 0], fov: 46, drift: [4, .3, -2], back: 1.95, low: 0.3 },
  { site: "cinema", hour: "night", sun: [128, 34], eye: [-8, 2.4, 27], at: [1.2, 6.8, -4], fov: 44, drift: [4, .4, -4], back: 1.45, low: 12 },
  { site: "cinema", hour: "night", sun: [128, 38], eye: [-14, 6, 30], at: [2, 22, -30], fov: 52, drift: [4, 2, -2] },
  { site: "field", hour: "first", sun: [22, 7], eye: [-7, 4.6, 52], at: [0, 10, 0], fov: 40, drift: [2, .5, -3], back: 1.6, low: -2.4 },
];
