import * as THREE from "three";
import { U } from "../glsl";
import { black, block, dustyLight, rod, steel, surface } from "./kit";
import type { Builder } from "./index";

/** An open-air cinema under the stars, showing a real MARWI film. */
export const cinema: Builder = ({ group, ground, still }) => {
  const W = 6.7, H = 11.9, Y = 7.4, frame = black(), metal = steel(), wood = surface({ color: 0x5a3f2a, rough: 0.7, wear: 0.5, dust: 0.25 });
  const film = new THREE.Texture(); film.colorSpace = THREE.SRGBColorSpace;
  const first = document.createElement("canvas"); first.width = first.height = 2; film.image = first; film.needsUpdate = true;
  const map = { value: film as THREE.Texture };
  const poster = new Image(); poster.onload = () => { if (map.value === film) { film.dispose(); film.image = poster; film.needsUpdate = true; } }; poster.src = "/media/marwi-poster.webp";
  let video: HTMLVideoElement | null = null, moving: THREE.VideoTexture | null = null;
  const sheet = surface({ color: 0x0b0b0c, rough: 0.9, wear: 0.05, dust: 0, uniforms: { tFilm: map }, head: "varying vec2 vT; uniform sampler2D tFilm;", vertex: "vT = uv;", surface: "totalEmissiveRadiance += texture2D(tFilm, vT).rgb * .62;" });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(W, H), sheet), z = -5; s.position.set(0, Y, z + 0.06); s.userData.shadow = false; group.add(s);
  group.add(block(W + 0.35, 0.18, 0.2, frame, 0, Y + H / 2 + 0.08, z), block(W + 0.35, 0.18, 0.2, frame, 0, Y - H / 2 - 0.08, z), block(0.18, H + 0.3, 0.2, frame, -W / 2 - 0.08, Y, z), block(0.18, H + 0.3, 0.2, frame, W / 2 + 0.08, Y, z), block(W, H, 0.05, frame, 0, Y, z - 0.03));
  for (const x of [-W / 2 - 0.08, W / 2 + 0.08]) {
    const y = ground(x, z); group.add(block(0.2, Y - H / 2 - y + 1, 0.2, frame, x, (Y - H / 2 + y) / 2, z));
    const a = new THREE.Vector3(x, Y + 1, z), b = new THREE.Vector3(x * 1.1, ground(x, z - 5) - 0.1, z - 5), l = a.distanceTo(b), t = rod(0.045, 0.045, l, metal, 0, 0, 0, 10); t.position.lerpVectors(a, b, 0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); group.add(t);
  }
  /* projector on its stand */
  const lensAt = new THREE.Vector3(6.6, 0, 11.5); lensAt.y = ground(lensAt.x, lensAt.z) + 2.6;
  const body = new THREE.Group(); body.position.copy(lensAt); body.lookAt(group.localToWorld(new THREE.Vector3(0, Y, z))); body.quaternion.premultiply(group.quaternion.clone().invert()); group.add(body);
  body.add(block(0.85, 0.7, 1.4, frame, 0, 0, -0.75, 0.06));
  const barrel = rod(0.2, 0.24, 0.5, metal, 0, 0, 0.1, 32); barrel.rotation.x = Math.PI / 2; body.add(barrel);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), surface({ color: 0x111111, rough: 0.2, wear: 0, dust: 0, glow: 0xffd9a8, glowPower: 14 })); eye.position.z = 0.36; body.add(eye);
  for (const [r, up] of [[0.42, 0.55], [0.42, -0.95]]) { const w = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 12, 48), metal); w.position.set(0.5, 0.35 + r, up - 0.8); w.rotation.y = Math.PI / 2; body.add(w); for (let i = 0; i < 3; i++) { const sp = rod(0.025, 0.025, r * 2, metal, 0.5, 0.35 + r, up - 0.8, 8); sp.rotation.x = (i * Math.PI) / 3; body.add(sp); } }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, f = new THREE.Vector3(lensAt.x + Math.sin(a) * 1.1, 0, lensAt.z + 0.7 + Math.cos(a) * 1.1); f.y = ground(f.x, f.z) - 0.1; const t = new THREE.Vector3(lensAt.x, lensAt.y - 0.3, lensAt.z + 0.7), l = t.distanceTo(f), g = rod(0.05, 0.04, l, metal, 0, 0, 0, 10); g.position.lerpVectors(f, t, 0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t.clone().sub(f).normalize()); group.add(g); }
  /* the beam: many thin sheets from the lens to the picture, so dust shows inside it */
  const L = lensAt.clone().add(new THREE.Vector3(0, 0, 0)), n = 14, pos: number[] = [], uv: number[] = [];
  for (let i = 0; i < n; i++) for (const flat of [0, 1]) {
    const k = (i + 0.5) / n - 0.5, a = flat ? [-W / 2, k * H] : [k * W, -H / 2], b = flat ? [W / 2, k * H] : [k * W, H / 2];
    pos.push(L.x, L.y, L.z, a[0], Y + a[1], z + 0.2, b[0], Y + b[1], z + 0.2); uv.push(0.5, 0, flat ? 0 : k + 0.5, 1, flat ? 1 : k + 0.5, 1);
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map(() => 0), 3)); bg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const beam = new THREE.Mesh(bg, dustyLight(`uniform vec3 uLens; uniform float uFlick; void main() {
      float d = distance(vP, uLens); vec3 q = vP * .16 + vec3(uTime * .02, -uTime * .012, 0.);
      float n = texture2D(tRipple, q.xy + q.z * .7).a * .6 + texture2D(tRipple, q.zy * 2.7 + q.x).a * .4;
      float k = smoothstep(.36, .72, n) * 1.3 + .22;
      gl_FragColor = vec4(vec3(1., .74, .5) * k * uFlick * .0052 * (1. / (.25 + d * .075)) * smoothstep(.1, 1.2, d), 1.);
    }`, { uLens: { value: group.localToWorld(L.clone()) }, uFlick: { value: 1 } }));
  beam.frustumCulled = false; beam.renderOrder = 9; beam.userData.shadow = false; group.add(beam);
  /* benches facing the picture */
  for (let row = 0; row < 3; row++) for (const x of [-3.1, 2.3]) {
    const zz = 3.2 + row * 2.6, y = ground(x, zz), b = new THREE.Group(); b.position.set(x + (row % 2) * 0.25, y, zz); b.rotation.y = -x * 0.025; group.add(b);
    b.add(block(4.3, 0.1, 0.62, wood, 0, 0.56, 0, 0.03), block(0.1, 0.62, 0.5, wood, -1.8, 0.24, 0), block(0.1, 0.62, 0.5, wood, 1.8, 0.24, 0));
  }
  const at = new THREE.Vector3(), sample = document.createElement("canvas"), pen = sample.getContext("2d", { willReadFrequently: true }); sample.width = 4; sample.height = 6;
  const colour = new THREE.Vector3(1, 0.42, 0.2), goal = colour.clone(); let since = 0;
  return {
    update({ t, dt }) {
      if (!video && !still) {
        video = document.createElement("video"); Object.assign(video, { src: "/media/marwi.mp4", muted: true, loop: true, playsInline: true, preload: "auto" });
        const v = video; v.addEventListener("playing", () => { if (!moving) { moving = new THREE.VideoTexture(v); moving.colorSpace = THREE.SRGBColorSpace; map.value = moving; } }, { once: true });
        v.play().catch(() => {});
      }
      if (video?.paused && since > 0.45) video.play().catch(() => {});
      // the sand takes the colour of whatever is on the screen
      if ((since += dt) > 0.5 && pen) {
        since = 0; const src = moving ? video! : poster.complete && poster.naturalWidth ? poster : null;
        if (src) { pen.drawImage(src, 0, 0, 4, 6); const d = pen.getImageData(0, 0, 4, 6).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += (d[i] / 255) ** 2.2; g += (d[i + 1] / 255) ** 2.2; b += (d[i + 2] / 255) ** 2.2; } goal.set(r, g, b).divideScalar(24).lerp(new THREE.Vector3(0.3, 0.3, 0.3), 0.25); }
      }
      colour.lerp(goal, Math.min(1, dt * 3));
      group.localToWorld(at.set(0, Y - 2.4, z + 1.2)); U.uLamp.value.set(at.x, at.y, at.z, 6.5); U.uLampCol.value.copy(colour).multiplyScalar(6); U.uLampAim.value.set(0, 0, 1).applyQuaternion(group.quaternion);
      (beam.material as THREE.ShaderMaterial).uniforms.uFlick.value = 0.92 + 0.08 * Math.sin(t * 23) * Math.sin(t * 7.3);
    },
    dispose() { video?.pause(); moving?.dispose(); film.dispose(); },
  };
};
