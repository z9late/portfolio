import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export { rng } from "./random";

export const RW = 6; // room width
export const RH = 3.5; // room height, floor to ceiling
export const RD = 4.6; // room depth
export const SLAB = 0.42; // floor slab thickness
export const PITCH = RH + SLAB;

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- shared materials ---------- */
export const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });

/** Same paint for the outside of the house, which must not pick up the rooms' own light. */
export const solidOut = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });

/** How strongly every room lights itself. Raised at night so all ten can glow without ten lamps. */
export const selfLight = { value: 0.1 };
const lit = new WeakSet<THREE.Material>();
export function selfLit(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (!(m instanceof THREE.MeshStandardMaterial) || lit.has(m)) return;
    lit.add(m);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSelf = selfLight;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uSelf;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uSelf;");
    };
  });
}

/** Room surfaces: a baked corner shadow drawn into a texture, tinted per vertex. */
const cornerShade = canvasTex(256, 256, (g) => {
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 256, 256);
  const edge = (x0: number, y0: number, x1: number, y1: number, a: number) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(30,16,50,${a})`);
    gr.addColorStop(0.35, `rgba(30,16,50,${a * 0.32})`);
    gr.addColorStop(1, "rgba(30,16,50,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  };
  edge(0, 0, 110, 0, 0.42);
  edge(256, 0, 146, 0, 0.42);
  edge(0, 0, 0, 120, 0.4);
  edge(0, 256, 0, 170, 0.46);
});
export const shaded = new THREE.MeshStandardMaterial({ vertexColors: true, map: cornerShade, roughness: 0.9 });

const blobTex = canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 63);
  gr.addColorStop(0, "rgba(20,8,36,.62)");
  gr.addColorStop(0.55, "rgba(20,8,36,.26)");
  gr.addColorStop(1, "rgba(20,8,36,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});
const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

export function glow(color: THREE.ColorRepresentation, intensity = 1) {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
}
export function paint(color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
}

/* ---------- geometry helpers ---------- */
type V3 = [number, number, number];
const tmpC = new THREE.Color();

function tint(g: THREE.BufferGeometry, color: THREE.ColorRepresentation) {
  tmpC.set(color);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = tmpC.r;
    a[i * 3 + 1] = tmpC.g;
    a[i * 3 + 2] = tmpC.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}

/** Collects static shapes and merges them into one draw call. */
export class Batch {
  private solids: THREE.BufferGeometry[] = [];
  private planes: THREE.BufferGeometry[] = [];
  private blobs: THREE.BufferGeometry[] = [];

  private push(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, p: V3, r: V3 = [0, 0, 0]) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.deleteAttribute("uv1");
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)));
    this.solids.push(tint(geo, color));
    return this;
  }
  /** Box given by its centre on x and z, and its bottom on y. */
  box(w: number, h: number, d: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, r?: V3) {
    return this.push(new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z], r);
  }
  soft(w: number, h: number, d: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, radius = 0.06, r?: V3) {
    return this.push(new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)), color, [x, y + h / 2, z], r);
  }
  cyl(rt: number, rb: number, h: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, r?: V3, seg = 20) {
    return this.push(new THREE.CylinderGeometry(rt, rb, h, seg), color, [x, y + h / 2, z], r);
  }
  ball(rad: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, seg = 16) {
    return this.push(new THREE.SphereGeometry(rad, seg, Math.ceil(seg * 0.7)), color, [x, y, z]);
  }
  torus(rad: number, tube: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, r?: V3) {
    return this.push(new THREE.TorusGeometry(rad, tube, 8, 28), color, [x, y, z], r);
  }
  tube(pts: V3[], rad: number, color: THREE.ColorRepresentation, seg = 24) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return this.push(new THREE.TubeGeometry(c, seg, rad, 8), color, [0, 0, 0]);
  }
  geo(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, p: V3 = [0, 0, 0], r?: V3) {
    return this.push(g, color, p, r);
  }
  plane(w: number, h: number, color: THREE.ColorRepresentation, p: V3, r: V3 = [0, 0, 0]) {
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)));
    this.planes.push(tint(g, color));
    return this;
  }
  /** Soft contact shadow on the floor. */
  blob(w: number, d: number, x: number, z: number, y = 0.012) {
    const g = new THREE.PlaneGeometry(w, d).toNonIndexed();
    g.rotateX(-Math.PI / 2).translate(x, y, z);
    this.blobs.push(g);
    return this;
  }
  build(parent: THREE.Object3D, body: THREE.Material = solid) {
    const add = (list: THREE.BufferGeometry[], m: THREE.Material, shadow: boolean) => {
      if (!list.length) return;
      const mesh = new THREE.Mesh(mergeGeometries(list), m);
      mesh.castShadow = shadow;
      mesh.receiveShadow = m !== blobMat;
      parent.add(mesh);
    };
    add(this.solids, body, true);
    add(this.planes, shaded, false);
    add(this.blobs, blobMat, false);
    this.solids = [];
    this.planes = [];
    this.blobs = [];
  }
}

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = shadow;
  return o;
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
export const easeOutBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
