import type * as THREE from "three";
import type { Site } from "../stops";

export interface Plot {
  group: THREE.Group;
  /** Height of the sand at a point of the site, relative to the site's own zero. */
  ground: (x: number, z: number) => number;
  low: boolean; still: boolean; gl: THREE.WebGLRenderer;
}
export interface Frame {
  /** Scroll position in stops, and the same counted from this site's first stop. */
  s: number; p: number; t: number; dt: number; age: number; sun: THREE.Vector3; ray: THREE.Ray; pointer: THREE.Vector2; active: number; cam: THREE.PerspectiveCamera; ratio: number;
}
export interface Piece { update(f: Frame): void; dispose?(): void }
export type Builder = (p: Plot) => Piece;

import { field } from "./field";
import { plant } from "./plant";
import { chat } from "./chat";
import { home } from "./home";
import { store } from "./store";
import { pipes } from "./pipes";
import { candles } from "./candles";
import { branch } from "./branch";
import { gym } from "./gym";
import { cinema } from "./cinema";
export const BUILD: Record<Site, Builder> = { field, plant, chat, home, store, pipes, candles, branch, gym, cinema };
