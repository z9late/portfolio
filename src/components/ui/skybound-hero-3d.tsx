import type { MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const HERO_TEXTURE_WEBP = "/hero-skybound-1080p.webp";
const HERO_TEXTURE_FALLBACK = "/hero-skybound.jpg";
const DEPTH_TEXTURE_WEBP = "/hero-skybound-depth.webp";
const DEPTH_TEXTURE_FALLBACK = "/hero-skybound-depth.png";

// 16:9 world plane matching 1920x1080 Full HD framing
const WORLD_W = 16.0;
const WORLD_H = 9.0;
const DEPTH_SCALE = 1.12;
const DEPTH_PIVOT = 0.54; // Centers 3D rotation pivot right on the caboose

/* ---------------- Pre-baked Seamless 256x256 FBM Cloud Noise Texture ---------------- */
function createTileableCloudNoiseTexture(size = 256): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);

  const hash2 = (x: number, y: number, seed: number) => {
    const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return h - Math.floor(h);
  };

  const sampleTileNoise = (u: number, v: number, freq: number, seed: number) => {
    const x = u * freq;
    const y = v * freq;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);

    const x0 = ((ix % freq) + freq) % freq;
    const x1 = (x0 + 1) % freq;
    const y0 = ((iy % freq) + freq) % freq;
    const y1 = (y0 + 1) % freq;

    const n00 = hash2(x0, y0, seed);
    const n10 = hash2(x1, y0, seed);
    const n01 = hash2(x0, y1, seed);
    const n11 = hash2(x1, y1, seed);

    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  };

  const sampleTileFbm = (u: number, v: number, baseFreq: number, seed: number) => {
    let sum = 0;
    let amp = 0.5;
    let freq = baseFreq;
    let norm = 0;
    for (let o = 0; o < 4; o++) {
      sum += amp * sampleTileNoise(u, v, freq, seed + o * 19.3);
      norm += amp;
      freq *= 2;
      amp *= 0.5;
    }
    return sum / norm;
  };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // R: broad billowy cumulus base; G: finer curling wisp detail
      const r = sampleTileFbm(u, v, 4, 1.3);
      const g = sampleTileFbm(u, v, 6, 4.7);
      const idx = (y * size + x) * 4;
      const rByte = Math.max(0, Math.min(255, Math.round(r * 255)));
      const gByte = Math.max(0, Math.min(255, Math.round(g * 255)));
      data[idx] = rByte;
      data[idx + 1] = gByte;
      data[idx + 2] = rByte;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/* ---------------- Shaders: 3D Depth-Displaced Hero Mesh ---------------- */
const heroVertexShader = /* glsl */ `
  uniform sampler2D uDepthMap;
  uniform float uDepthScale;
  uniform float uDepthPivot;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    float depth = texture2D(uDepthMap, uv).r;

    // Taper displacement gently at the outer border so borders stay rock-solid
    float borderFade =
      smoothstep(0.0, 0.05, uv.x) *
      smoothstep(0.0, 0.05, 1.0 - uv.x) *
      smoothstep(0.0, 0.05, uv.y) *
      smoothstep(0.0, 0.05, 1.0 - uv.y);

    vec3 displaced = position;
    displaced.z += (depth - uDepthPivot) * uDepthScale * mix(0.35, 1.0, borderFade);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const heroFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uColorMap;
  uniform sampler2D uDepthMap;
  uniform vec2 uPointer;
  uniform float uReducedMotion;
  uniform vec3 uWinFlicker;
  uniform vec2 uLantern;
  uniform float uLaptopPulse;
  uniform float uSunPulse;
  uniform float uRayShift;

  varying vec2 vUv;

  // Aspect-corrected radial distance (16:9), branchless & sqrt-free
  float radialGlow(vec2 uv, vec2 center, float radius) {
    vec2 diff = uv - center;
    diff.x *= 1.7778;
    return exp(-dot(diff, diff) / (radius * radius));
  }

  // Smooth C1 triangle wave in [0, 1] with zero trig instructions
  float smoothWave(float x) {
    float t = abs(fract(x) * 2.0 - 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  void main() {
    float motion = 1.0 - uReducedMotion;

    // 1. Subtle tangent micro-parallax refinement (faded at screen borders to prevent UV clamp smear)
    float depthSample = texture2D(uDepthMap, vUv).r;
    float edgeSafe =
      smoothstep(0.0, 0.08, vUv.x) *
      smoothstep(0.0, 0.08, 1.0 - vUv.x) *
      smoothstep(0.0, 0.08, vUv.y) *
      smoothstep(0.0, 0.08, 1.0 - vUv.y);
    vec2 parallaxOffset = uPointer * (depthSample - 0.5) * vec2(0.0065, 0.0045) * edgeSafe * motion;

    vec2 uv = clamp(vUv + parallaxOffset, vec2(0.001), vec2(0.999));
    vec3 color = texture2D(uColorMap, uv).rgb;

    // Note: WebGL UV y=0 is bottom, y=1 is top (1.0 - imageY)
    // 2. Crisp warm tungsten caboose windows (tight radii keep siding dark & sharp)
    float wLeft  = radialGlow(uv, vec2(0.206, 0.624), 0.030) * uWinFlicker.x;
    float wMid1  = radialGlow(uv, vec2(0.300, 0.600), 0.038) * uWinFlicker.y;
    float wMid2  = radialGlow(uv, vec2(0.340, 0.602), 0.044) * uWinFlicker.z;
    float wFront = radialGlow(uv, vec2(0.410, 0.585), 0.036) * uWinFlicker.y;
    float wDoor  = radialGlow(uv, vec2(0.457, 0.605), 0.038) * uWinFlicker.x;
    float wCup   = radialGlow(uv, vec2(0.308, 0.762), 0.031) * uWinFlicker.z;

    float windowsGlow = (wLeft * 0.48 + wMid1 * 0.72 + wMid2 * 0.92 + wFront * 0.66 + wDoor * 0.72 + wCup * 0.36) * motion;
    vec3 tungstenColor = vec3(1.0, 0.72, 0.34);
    color += tungstenColor * windowsGlow * 0.19;

    // 3. Swaying left post oil lantern flame glow (sway & flicker hoisted to uLantern)
    vec2 lanternPos = vec2(0.118 + uLantern.x, 0.602);
    float lanternCore = radialGlow(uv, lanternPos, 0.038) * uLantern.y;
    float lanternHalo = radialGlow(uv, lanternPos, 0.115) * uLantern.y;
    color += vec3(1.0, 0.78, 0.42) * lanternCore * 0.36 * motion;
    color += vec3(0.95, 0.56, 0.22) * lanternHalo * 0.14 * motion;

    // 4. Breathing cool cyan-blue laptop screen aura (illuminates sweater & railing)
    float laptopCore = radialGlow(uv, vec2(0.522, 0.512), 0.052) * uLaptopPulse;
    float laptopSpill = radialGlow(uv, vec2(0.506, 0.518), 0.135) * uLaptopPulse;
    color += vec3(0.56, 0.86, 1.0) * laptopCore * 0.32 * motion;
    color += vec3(0.28, 0.64, 0.96) * laptopSpill * 0.13 * motion;

    // 5. Golden-hour atmospheric perspective, sun scatter & folded diagonal god rays
    float farMask = 1.0 - smoothstep(0.12, 0.58, depthSample);
    float sunBloom = radialGlow(uv, vec2(0.93, 0.63), 0.68) * uSunPulse;
    color += vec3(1.0, 0.82, 0.54) * sunBloom * (0.072 + 0.105 * farMask);

    // Low-cost diagonal golden god rays from upper-right (1.05, 0.80) — zero separate overdraw pass
    vec2 rayDelta = uv - vec2(1.05, 0.80);
    float rayDist = length(rayDelta);
    float rayFan = rayDelta.y / max(rayDist, 0.001);
    float rayA = smoothWave(rayFan * 2.6 + uRayShift);
    float rayB = smoothWave(rayFan * 4.7 - uRayShift * 0.65 + 0.37);
    float rayBeams = rayA * 0.58 + rayB * 0.42;
    rayBeams *= rayBeams;
    float rayMask = smoothstep(1.34, 0.14, rayDist) * smoothstep(0.06, 0.46, uv.y);
    color += vec3(1.0, 0.84, 0.56) * rayBeams * rayMask * uSunPulse * (0.036 + 0.088 * farMask);

    // Subtle rim light responding to pointer 3D camera shift
    float rimShift = radialGlow(uv, vec2(0.62 - uPointer.x * 0.14, 0.56 + uPointer.y * 0.08), 0.46);
    color += vec3(0.94, 0.84, 0.66) * rimShift * 0.032 * motion;

    // Soft cinematic edge vignette keeping editorial #E1E0CC text razor-legible
    vec2 centered = (vUv - 0.5) * vec2(1.18, 1.08);
    float vig = 1.0 - smoothstep(0.45, 1.05, dot(centered, centered));
    color *= mix(0.84, 1.03, vig);

    // Ultra-lightweight 2-ALU procedural film grain (eliminates DOM .noise-overlay)
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color = max(color + (grain - 0.5) * 0.028, 0.0);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* ---------------- Shaders: 3D Volumetric Cloud Sea Plane (Pre-baked FBM) ---------------- */
const cloudVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const cloudFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uNoiseMap;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uOpacity;
  uniform vec3 uColorWarm;
  uniform vec3 uColorShadow;

  varying vec2 vUv;

  void main() {
    vec2 baseUv = vUv * vec2(1.45, 0.95);
    vec2 uv1 = baseUv + vec2(-uTime * uSpeed, uTime * uSpeed * 0.06);
    float n1 = texture2D(uNoiseMap, uv1).r;

    vec2 uv2 = baseUv * 1.65 + vec2(-uTime * uSpeed * 1.52, -n1 * 0.16 + 0.37);
    float n2 = texture2D(uNoiseMap, uv2).g;

    float density = smoothstep(0.38, 0.74, n1 * 0.58 + n2 * 0.42);

    // Mask softly so clouds concentrate along the horizon & cliff abyss (especially right side)
    float edgeFadeX = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
    float edgeFadeY = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.68, 0.98, vUv.y));
    float cliffAvoid = smoothstep(0.30, 0.62, vUv.x + (0.45 - vUv.y) * 0.35);

    float alpha = density * edgeFadeX * edgeFadeY * mix(0.28, 1.0, cliffAvoid) * uOpacity;

    // Sunlit warm top-right rim shading
    float sunLit = smoothstep(0.18, 0.88, vUv.x * 0.72 + vUv.y * 0.42 + n2 * 0.25);
    vec3 col = mix(uColorShadow, uColorWarm, sunLit);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* ---------------- Shaders: 3D Volumetric Stovepipe Smoke ---------------- */
const smokeVertexShader = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute float aDrift;

  uniform float uTime;
  uniform vec3 uOrigin;
  uniform float uPixelRatio;
  uniform float uViewportHeight;

  varying float vLife;
  varying float vAngle;

  void main() {
    float life = fract(uTime * 0.165 + aPhase);
    vLife = life;
    vAngle = aPhase * 6.2831 + uTime * (0.28 + aDrift * 0.15);

    // Anchor tightly to the stovepipe rim at life=0, then curl gently rightward in the wind
    float curlEnvelope = smoothstep(0.0, 0.12, life);
    vec3 pos = uOrigin;
    pos.x += life * 2.55 + sin(life * 5.8 + uTime * 1.15 + aPhase * 12.0) * (0.09 + life * 0.24) * curlEnvelope + aDrift * life * 0.45;
    pos.y += life * 2.85 + cos(life * 3.4 + aPhase * 8.0) * 0.08 * life;
    pos.z += sin(life * 4.0 + aPhase * 10.0) * 0.18 * curlEnvelope - life * 0.35;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float grow = mix(0.28, 1.85, pow(max(life, 0.0001), 0.72));
    float vpScale = uViewportHeight / 1080.0;
    gl_PointSize = clamp((aSize * grow * uPixelRatio * vpScale * 260.0) / max(-mvPosition.z, 1.0), 2.0, 58.0);
  }
`;

const smokeFragmentShader = /* glsl */ `
  precision highp float;

  varying float vLife;
  varying float vAngle;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float cs = cos(vAngle);
    float sn = sin(vAngle);
    vec2 rc = mat2(cs, -sn, sn, cs) * c;

    // Soft organic billowy puff silhouette
    float d = length(rc * vec2(1.0, 1.14));
    float lobe = length(rc - vec2(0.11, -0.06)) * 1.18;
    float soft = smoothstep(0.5, 0.04, min(d, lobe));
    soft = soft * pow(max(soft, 0.0001), 0.65);

    // Fade in cleanly right from the stovepipe rim and dissolve smoothly into upper sky
    float lifeFade = smoothstep(0.0, 0.08, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife));

    // Linear-calibrated warm golden sun-rim on right edge, cool slate shadow on left
    float sunRim = smoothstep(-0.35, 0.42, c.x - c.y * 0.35);
    vec3 col = mix(vec3(0.32, 0.34, 0.37), vec3(1.12, 0.88, 0.58), sunRim);

    gl_FragColor = vec4(col, soft * lifeFade * 0.27);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* ---------------- Shaders: 3D Sunlit Bokeh Dust & Sky Embers ---------------- */
const dustVertexShader = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aWarmth;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uViewportHeight;

  varying float vTwinkle;
  varying float vWarmth;
  varying float vDepthBlur;

  void main() {
    vec3 pos = position;

    // Continuous 3D atmospheric drift wrapped cleanly inside the 3D frustum volume
    float dx = mod(pos.x + uTime * aSpeed * 0.38 + 9.5, 19.0) - 9.5;
    float dy = mod(pos.y + uTime * aSpeed * 0.18 + 5.5, 11.0) - 5.5;
    dy += sin(uTime * 0.75 + aPhase) * 0.22;
    float dz = pos.z + cos(uTime * 0.55 + aPhase * 1.3) * 0.18;

    vec4 mvPosition = modelViewMatrix * vec4(dx, dy, dz, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthDist = max(-mvPosition.z, 1.2);
    // Closer particles exhibit soft cinematic foreground bokeh
    vDepthBlur = smoothstep(9.0, 4.5, depthDist);
    vTwinkle = 0.32 + 0.68 * (0.5 + 0.5 * sin(uTime * (1.35 + aSpeed * 0.6) + aPhase));
    vWarmth = aWarmth;

    float vpScale = uViewportHeight / 1080.0;
    gl_PointSize = clamp((aScale * uPixelRatio * vpScale * 48.0) / depthDist, 1.5, 20.0);
  }
`;

const dustFragmentShader = /* glsl */ `
  precision highp float;

  varying float vTwinkle;
  varying float vWarmth;
  varying float vDepthBlur;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float radial = smoothstep(0.5, 0.0, d);

    // Crisp star-like pinpoint in distance, soft bokeh orb close to lens (zero discard for TBDR GPUs)
    float shape = radial * mix(radial * radial, 1.0, vDepthBlur);
    float alpha = shape * vTwinkle * mix(0.68, 0.28, vDepthBlur);

    // Linear-calibrated luminous warm gold & cool laptop-cyan accents
    vec3 warmGold = vec3(1.15, 0.82, 0.40);
    vec3 coolCyan = vec3(0.42, 0.84, 1.15);
    vec3 col = mix(coolCyan, warmGold, vWarmth);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface SkyboundHero3DProps {
  /** Framer Motion scroll progress (0..1 across hero height) for zero-rerender 3D dolly */
  scrollProgress?: MotionValue<number>;
  /** Interactive 3D depth multiplier (e.g. 1.0 full 3D, 0.35 calm mode) */
  depthIntensity?: number;
}

export const SkyboundHero3D = ({
  scrollProgress,
  depthIntensity = 1,
}: SkyboundHero3DProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollProgressRef = useRef(scrollProgress);
  const depthIntensityRef = useRef(depthIntensity);
  const staticRenderRef = useRef<(() => void) | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [fallbackHidden, setFallbackHidden] = useState(false);

  scrollProgressRef.current = scrollProgress;
  depthIntensityRef.current = depthIntensity;

  // Unmount fallback <img> after reveal fade to free the 8.3 MB decoded bitmap; re-show on context loss
  useEffect(() => {
    if (!sceneReady) {
      setFallbackHidden(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setFallbackHidden(true);
    }, 750);
    return () => window.clearTimeout(timer);
  }, [sceneReady]);

  // Re-render a static frame when depthIntensity changes while paused in reduced-motion mode
  useEffect(() => {
    staticRenderRef.current?.();
  }, [depthIntensity]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        stencil: false,
        powerPreference: "high-performance",
      });
    } catch {
      // Fallback gracefully to the crisp 1080p backdrop <img> if WebGL is unavailable
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setClearColor(0x050504, 1);

    const scene = new THREE.Scene();

    const FOV = 38;
    const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 100);
    const halfFovRad = THREE.MathUtils.degToRad(FOV * 0.5);
    const tanHalfFov = Math.tan(halfFovRad);

    let baseCameraZ = 12.2;
    let currentAspect = 16 / 9;

    const getAdaptiveDpr = () => {
      const isMobile = Math.min(window.innerWidth, window.innerHeight) < 768;
      return Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
    };

    const computeCoverCameraZ = (aspect: number) => {
      // Balanced overscan keeps the full iconic composition (including left lantern post & right pole)
      // inside 16:9 1080p framing while guaranteeing zero black edge gaps during 3D orbit
      const overscan = 1.075;
      const farOffset = DEPTH_PIVOT * DEPTH_SCALE * 0.65;
      const zForHeight = WORLD_H / overscan / (2 * tanHalfFov) - farOffset;
      const zForWidth =
        WORLD_W / overscan / (2 * tanHalfFov * Math.max(aspect, 0.35)) - farOffset;
      return Math.max(3.6, Math.min(zForHeight, zForWidth));
    };

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;

    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin("anonymous");
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const loadWithFallback = (
      primary: string,
      fallback: string,
      isColor: boolean
    ): Promise<THREE.Texture> =>
      new Promise((resolve, reject) => {
        const configure = (tex: THREE.Texture) => {
          if (isColor) {
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.anisotropy = maxAnisotropy;
            tex.colorSpace = THREE.SRGBColorSpace;
          } else {
            tex.generateMipmaps = false;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.anisotropy = 1;
          }
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.needsUpdate = true;
          resolve(tex);
        };
        texLoader.load(primary, configure, undefined, () => {
          texLoader.load(fallback, configure, undefined, (err) => {
            reject(err);
          });
        });
      });

    let disposed = false;
    let sceneBuilt = false;
    let contextLost = false;
    let rafId = 0;
    let isVisible = true;
    let time = 0;
    let lastTs = performance.now();

    // Cached container bounds — updated on resize / IntersectionObserver, never inside pointermove
    const cachedRect = { left: 0, docTop: 0, width: 0, height: 0 };
    const syncCachedRect = (rect?: DOMRectReadOnly | DOMRect) => {
      const r = rect ?? container.getBoundingClientRect();
      cachedRect.left = r.left;
      cachedRect.docTop = r.top + window.scrollY;
      cachedRect.width = r.width;
      cachedRect.height = r.height;
    };

    // Pre-allocated scratch objects (zero per-frame allocations)
    const lookTarget = new THREE.Vector3();

    // Pointer & drag state in normalized [-1, 1]
    let targetX = 0;
    let targetY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;

    // Disposable resource registry
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // References to animated uniforms & conditional meshes
    let heroUniforms: {
      uColorMap: { value: THREE.Texture };
      uDepthMap: { value: THREE.Texture };
      uDepthScale: { value: number };
      uDepthPivot: { value: number };
      uTexelSize: { value: THREE.Vector2 };
      uPointer: { value: THREE.Vector2 };
      uReducedMotion: { value: number };
      uWinFlicker: { value: THREE.Vector3 };
      uLantern: { value: THREE.Vector2 };
      uLaptopPulse: { value: number };
      uSunPulse: { value: number };
      uRayShift: { value: number };
    } | null = null;

    let cloudUniforms: {
      uNoiseMap: { value: THREE.Texture };
      uTime: { value: number };
      uSpeed: { value: number };
      uOpacity: { value: number };
      uColorWarm: { value: THREE.Color };
      uColorShadow: { value: THREE.Color };
    } | null = null;

    let smokeUniforms: {
      uTime: { value: number };
      uOrigin: { value: THREE.Vector3 };
      uPixelRatio: { value: number };
      uViewportHeight: { value: number };
    } | null = null;

    let dustUniforms: {
      uTime: { value: number };
      uPixelRatio: { value: number };
      uViewportHeight: { value: number };
    } | null = null;

    let smokePoints: THREE.Points | null = null;

    const updateSize = () => {
      syncCachedRect();
      const width = Math.max(1, cachedRect.width);
      const height = Math.max(1, cachedRect.height);
      const dpr = getAdaptiveDpr();

      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);

      const aspect = width / height;
      currentAspect = aspect;
      camera.aspect = aspect;
      baseCameraZ = computeCoverCameraZ(aspect);
      camera.updateProjectionMatrix();

      if (smokeUniforms) {
        smokeUniforms.uPixelRatio.value = dpr;
        smokeUniforms.uViewportHeight.value = height;
      }
      if (dustUniforms) {
        dustUniforms.uPixelRatio.value = dpr;
        dustUniforms.uViewportHeight.value = height;
      }
      // Hide chimney smoke on narrow portrait viewports where the stovepipe is cropped off-screen
      if (smokePoints) {
        smokePoints.visible = aspect >= 0.95;
      }
    };

    const renderFrame = (t: number) => {
      if (!sceneBuilt || disposed || contextLost) return;

      const rawScroll = scrollProgressRef.current?.get() ?? 0;
      const scrollP = Math.max(0, Math.min(1, rawScroll));
      const depthMult = depthIntensityRef.current;
      const motion = reducedMotion ? 0 : 1;

      // Scale horizontal camera excursion down slightly on ultrawide so borders never clip
      const ultraWideScale = currentAspect > 1.85 ? Math.max(0.55, 1.85 / currentAspect) : 1.0;

      // Autonomous calm cinematic camera figure-8 breathing
      const autoX = reducedMotion ? 0 : Math.sin(t * 0.24) * 0.16 + Math.cos(t * 0.13) * 0.07;
      const autoY = reducedMotion ? 0 : Math.cos(t * 0.19) * 0.08;
      const autoZoom = reducedMotion ? 0 : Math.sin(t * 0.21 + 0.6) * 0.16;

      const pointerSumX = reducedMotion ? 0 : smoothX + dragOffsetX;
      const pointerSumY = reducedMotion ? 0 : smoothY + dragOffsetY;

      const camX = (autoX + pointerSumX * 0.56) * depthMult * ultraWideScale;
      const camY = (autoY + pointerSumY * 0.28 + scrollP * 0.36) * depthMult;
      const camZ = baseCameraZ + autoZoom - scrollP * 0.95;

      camera.position.set(camX, camY, camZ);
      // Orbit around the caboose pivot in 3D space
      lookTarget.set(camX * 0.22, camY * 0.24 - scrollP * 0.12, 0.15);
      camera.lookAt(lookTarget);
      // Ultra-subtle intrinsic cinematic roll with horizontal parallax (preserves lookAt orientation)
      if (!reducedMotion) {
        camera.rotateZ(-pointerSumX * 0.011 * depthMult * ultraWideScale);
      }

      if (heroUniforms) {
        heroUniforms.uDepthScale.value = DEPTH_SCALE * depthMult;
        heroUniforms.uPointer.value.set(pointerSumX, pointerSumY);
        heroUniforms.uReducedMotion.value = reducedMotion ? 1.0 : 0.0;

        // Hoist all uTime-only flicker/sway/pulse trig out of heroFragmentShader
        if (reducedMotion) {
          heroUniforms.uWinFlicker.value.set(0.84, 0.82, 0.85);
          heroUniforms.uLantern.value.set(0, 0.78);
          heroUniforms.uLaptopPulse.value = 0.84;
          heroUniforms.uSunPulse.value = 0.88;
          heroUniforms.uRayShift.value = 0;
        } else {
          const f1 = 0.84 + 0.11 * Math.sin(t * 3.1 + 0.7) + 0.05 * Math.sin(t * 7.9 + 1.4);
          const f2 = 0.82 + 0.12 * Math.sin(t * 2.7 + 2.3) + 0.06 * Math.sin(t * 6.4 + 0.3);
          const f3 = 0.85 + 0.10 * Math.sin(t * 3.8 + 4.1) + 0.05 * Math.sin(t * 8.5 + 2.1);
          heroUniforms.uWinFlicker.value.set(f1, f2, f3);

          const lanternSwayX = Math.sin(t * 1.45) * 0.002 * motion;
          const lanternFlicker =
            0.78 + 0.14 * Math.sin(t * 4.4 + 1.2) + 0.08 * Math.sin(t * 10.7);
          heroUniforms.uLantern.value.set(lanternSwayX, lanternFlicker);

          heroUniforms.uLaptopPulse.value =
            0.84 + 0.10 * Math.sin(t * 2.15 + 0.6) + 0.06 * Math.sin(t * 7.2);
          heroUniforms.uSunPulse.value = 0.88 + 0.12 * Math.sin(t * 0.52);
          heroUniforms.uRayShift.value = t * 0.045;
        }
      }

      if (cloudUniforms) cloudUniforms.uTime.value = reducedMotion ? 0 : t;
      if (smokeUniforms) smokeUniforms.uTime.value = reducedMotion ? 0.5 : t;
      if (dustUniforms) dustUniforms.uTime.value = reducedMotion ? 0 : t;

      renderer.render(scene, camera);
    };

    staticRenderRef.current = () => {
      if (sceneBuilt && !disposed && !contextLost && reducedMotion) {
        renderFrame(0);
      }
    };

    const tick = (now: number) => {
      if (disposed || contextLost) {
        rafId = 0;
        return;
      }
      if (!isVisible || document.hidden || reducedMotion) {
        rafId = 0;
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;
      time += dt;

      // Frame-rate independent exponential smoothing
      const damp = 1 - Math.exp(-4.8 * dt);
      smoothX += (targetX - smoothX) * damp;
      smoothY += (targetY - smoothY) * damp;
      if (!isDragging) {
        const springBack = 1 - Math.exp(-3.2 * dt);
        dragOffsetX += (0 - dragOffsetX) * springBack;
        dragOffsetY += (0 - dragOffsetY) * springBack;
      }

      renderFrame(time);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (
        !sceneBuilt ||
        disposed ||
        contextLost ||
        rafId !== 0 ||
        reducedMotion ||
        !isVisible ||
        document.hidden
      ) {
        return;
      }
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    // Load 1920x1080 hero texture + matched 3D depth map, then assemble 3D world
    Promise.allSettled([
      loadWithFallback(HERO_TEXTURE_WEBP, HERO_TEXTURE_FALLBACK, true),
      loadWithFallback(DEPTH_TEXTURE_WEBP, DEPTH_TEXTURE_FALLBACK, false),
    ]).then(([colorRes, depthRes]) => {
      if (colorRes.status !== "fulfilled" || depthRes.status !== "fulfilled") {
        if (colorRes.status === "fulfilled") colorRes.value.dispose();
        if (depthRes.status === "fulfilled") depthRes.value.dispose();
        return;
      }

      const colorTex = colorRes.value;
      const depthTex = depthRes.value;

      if (disposed) {
        colorTex.dispose();
        depthTex.dispose();
        return;
      }

      textures.push(colorTex, depthTex);

      const depthImg = depthTex.image as { width?: number; height?: number } | undefined;
      const depthW = depthImg?.width && depthImg.width > 0 ? depthImg.width : 1280;
      const depthH = depthImg?.height && depthImg.height > 0 ? depthImg.height : 720;

      /* -------- 1. 3D Depth-Displaced Hero Mesh (96x54 exact 16:9 grid) -------- */
      const heroGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_H, 96, 54);
      geometries.push(heroGeo);

      heroUniforms = {
        uColorMap: { value: colorTex },
        uDepthMap: { value: depthTex },
        uDepthScale: { value: DEPTH_SCALE },
        uDepthPivot: { value: DEPTH_PIVOT },
        uTexelSize: { value: new THREE.Vector2(1 / depthW, 1 / depthH) },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
        uWinFlicker: { value: new THREE.Vector3(0.84, 0.82, 0.85) },
        uLantern: { value: new THREE.Vector2(0, 0.78) },
        uLaptopPulse: { value: 0.84 },
        uSunPulse: { value: 0.88 },
        uRayShift: { value: 0 },
      };

      const heroMat = new THREE.ShaderMaterial({
        vertexShader: heroVertexShader,
        fragmentShader: heroFragmentShader,
        uniforms: heroUniforms,
      });
      materials.push(heroMat);

      const heroMesh = new THREE.Mesh(heroGeo, heroMat);
      scene.add(heroMesh);

      /* -------- 2. Lightweight 3D Volumetric Cloud Sea Plane (Pre-baked 256x256 FBM) -------- */
      const cloudNoiseTex = createTileableCloudNoiseTexture(256);
      textures.push(cloudNoiseTex);

      const cloudGeo = new THREE.PlaneGeometry(15.6, 6.4, 1, 1);
      geometries.push(cloudGeo);

      cloudUniforms = {
        uNoiseMap: { value: cloudNoiseTex },
        uTime: { value: 0 },
        uSpeed: { value: 0.016 },
        uOpacity: { value: 0.25 },
        uColorWarm: { value: new THREE.Color(0xffe7bd) },
        uColorShadow: { value: new THREE.Color(0x9a826e) },
      };

      const cloudMat = new THREE.ShaderMaterial({
        vertexShader: cloudVertexShader,
        fragmentShader: cloudFragmentShader,
        uniforms: cloudUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      materials.push(cloudMat);

      const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      cloudMesh.position.set(2.15, -1.7, -0.28);
      cloudMesh.renderOrder = 2;
      scene.add(cloudMesh);

      /* -------- 3. True 3D Stovepipe Smoke Plume -------- */
      // Exact 3D anchor mapped to stovepipe rim (u=0.402, v=1-0.172=0.828, depth=0.482)
      const smokeOrigin = new THREE.Vector3(
        (0.402 - 0.5) * WORLD_W,
        (0.828 - 0.5) * WORLD_H,
        (0.482 - DEPTH_PIVOT) * DEPTH_SCALE + 0.12
      );
      const smokeCount = 34;
      const smokePositions = new Float32Array(smokeCount * 3);
      const smokePhases = new Float32Array(smokeCount);
      const smokeSizes = new Float32Array(smokeCount);
      const smokeDrifts = new Float32Array(smokeCount);

      for (let i = 0; i < smokeCount; i++) {
        smokePositions[i * 3] = 0;
        smokePositions[i * 3 + 1] = 0;
        smokePositions[i * 3 + 2] = 0;
        smokePhases[i] = i / smokeCount;
        smokeSizes[i] = 1.65 + (i % 5) * 0.28;
        smokeDrifts[i] = ((i * 37) % 100) / 100 - 0.5;
      }

      const smokeGeo = new THREE.BufferGeometry();
      smokeGeo.setAttribute("position", new THREE.BufferAttribute(smokePositions, 3));
      smokeGeo.setAttribute("aPhase", new THREE.BufferAttribute(smokePhases, 1));
      smokeGeo.setAttribute("aSize", new THREE.BufferAttribute(smokeSizes, 1));
      smokeGeo.setAttribute("aDrift", new THREE.BufferAttribute(smokeDrifts, 1));
      geometries.push(smokeGeo);

      const dprNow = getAdaptiveDpr();
      const heightNow = Math.max(1, container.clientHeight || window.innerHeight);

      smokeUniforms = {
        uTime: { value: 0 },
        uOrigin: { value: smokeOrigin },
        uPixelRatio: { value: dprNow },
        uViewportHeight: { value: heightNow },
      };

      const smokeMat = new THREE.ShaderMaterial({
        vertexShader: smokeVertexShader,
        fragmentShader: smokeFragmentShader,
        uniforms: smokeUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      materials.push(smokeMat);

      smokePoints = new THREE.Points(smokeGeo, smokeMat);
      smokePoints.frustumCulled = false;
      smokePoints.renderOrder = 3;
      scene.add(smokePoints);

      /* -------- 4. True 3D Floating Sunlit Dust & Foreground Bokeh Embers -------- */
      const dustCount = 165;
      const dustPos = new Float32Array(dustCount * 3);
      const dustScale = new Float32Array(dustCount);
      const dustPhase = new Float32Array(dustCount);
      const dustSpeed = new Float32Array(dustCount);
      const dustWarmth = new Float32Array(dustCount);

      // Deterministic pseudo-random distribution across near, mid, and far 3D Z planes
      const pseudo = (n: number) => {
        const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return s - Math.floor(s);
      };

      for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (pseudo(i * 3 + 1) - 0.5) * 18.0;
        dustPos[i * 3 + 1] = (pseudo(i * 3 + 2) - 0.5) * 10.0;
        // Spread from far background (-0.8) to right in front of the lens (+3.2) for rich 3D parallax
        dustPos[i * 3 + 2] = -0.8 + pseudo(i * 3 + 3) * 4.0;
        dustScale[i] = 0.75 + pseudo(i * 7 + 4) * 2.15;
        dustPhase[i] = pseudo(i * 11 + 5) * Math.PI * 2;
        dustSpeed[i] = 0.35 + pseudo(i * 13 + 6) * 0.95;
        // Mostly warm golden sunlight motes with occasional cool laptop-cyan accents
        dustWarmth[i] = pseudo(i * 17 + 7) > 0.22 ? 1.0 : 0.0;
      }

      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
      dustGeo.setAttribute("aScale", new THREE.BufferAttribute(dustScale, 1));
      dustGeo.setAttribute("aPhase", new THREE.BufferAttribute(dustPhase, 1));
      dustGeo.setAttribute("aSpeed", new THREE.BufferAttribute(dustSpeed, 1));
      dustGeo.setAttribute("aWarmth", new THREE.BufferAttribute(dustWarmth, 1));
      geometries.push(dustGeo);

      dustUniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: dprNow },
        uViewportHeight: { value: heightNow },
      };

      const dustMat = new THREE.ShaderMaterial({
        vertexShader: dustVertexShader,
        fragmentShader: dustFragmentShader,
        uniforms: dustUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      materials.push(dustMat);

      const dustPoints = new THREE.Points(dustGeo, dustMat);
      dustPoints.frustumCulled = false;
      dustPoints.renderOrder = 4;
      scene.add(dustPoints);

      sceneBuilt = true;
      updateSize();
      if (!contextLost) {
        renderer.compile(scene, camera);
        renderFrame(0);
        setSceneReady(true);
        startLoop();
      }
    });

    /* -------- WebGL Context Loss & Restoration -------- */
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      setSceneReady(false);
    };

    const onContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      if (!sceneBuilt) return;
      updateSize();
      renderer.compile(scene, camera);
      renderFrame(reducedMotion ? 0 : time);
      setSceneReady(true);
      startLoop();
    };

    /* -------- Event Listeners -------- */
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !isVisible || reducedMotion) return;
      if (cachedRect.width <= 0 || cachedRect.height <= 0) return;

      const top = cachedRect.docTop - window.scrollY;
      const nx = ((e.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
      const ny = -(((e.clientY - top) / cachedRect.height) * 2 - 1);
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));

      if (isDragging) {
        const dx = ((e.clientX - dragStartX) / cachedRect.width) * 1.4;
        const dy = -((e.clientY - dragStartY) / cachedRect.height) * 1.1;
        dragOffsetX = Math.max(-0.65, Math.min(0.65, dx));
        dragOffsetY = Math.max(-0.45, Math.min(0.45, dy));
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (
        e.pointerType !== "mouse" ||
        !e.isPrimary ||
        e.button !== 0 ||
        !isVisible ||
        reducedMotion
      ) {
        return;
      }
      const top = cachedRect.docTop - window.scrollY;
      if (
        e.clientX < cachedRect.left ||
        e.clientX > cachedRect.left + cachedRect.width ||
        e.clientY < top ||
        e.clientY > top + cachedRect.height
      ) {
        return;
      }
      // Only engage subtle 3D drag-orbit when clicking the hero backdrop directly
      const target = e.target as Element | null;
      if (target && target.closest("a, button, nav, h1, p, span, input")) return;

      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      isDragging = false;
    };

    const onWindowBlur = () => {
      isDragging = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        stopLoop();
        targetX = 0;
        targetY = 0;
        smoothX = 0;
        smoothY = 0;
        dragOffsetX = 0;
        dragOffsetY = 0;
        isDragging = false;
        renderFrame(0);
      } else {
        startLoop();
      }
    };

    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("mouseleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotionQuery.addEventListener("change", onMotionChange);

    // Initialize cached rect immediately for any early mouse movement
    syncCachedRect();

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        updateSize();
        if (reducedMotion) renderFrame(0);
      });
      ro.observe(container);
    } else {
      window.addEventListener("resize", updateSize);
    }

    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            isVisible = entry.isIntersecting;
            syncCachedRect(entry.boundingClientRect);
          } else {
            isVisible = true;
          }
          if (isVisible) {
            startLoop();
          } else {
            isDragging = false;
            stopLoop();
          }
        },
        { threshold: 0.02 }
      );
      io.observe(container);
    }

    return () => {
      disposed = true;
      staticRenderRef.current = null;
      stopLoop();
      canvas.removeEventListener("webglcontextlost", onContextLost, false);
      canvas.removeEventListener("webglcontextrestored", onContextRestored, false);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("mouseleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", updateSize);
      if (io) io.disconnect();

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#050504]"
    >
      {/* Instant Full HD 1920x1080 paint layer while WebGL initializes or on WebGL context loss */}
      {!fallbackHidden && (
        <picture>
          <source srcSet={HERO_TEXTURE_WEBP} type="image/webp" />
          <img
            src={HERO_TEXTURE_FALLBACK}
            alt=""
            aria-hidden="true"
            width={1920}
            height={1080}
            crossOrigin="anonymous"
            decoding="async"
            fetchPriority="high"
            className={`h-full w-full scale-[1.07] object-cover transition-opacity duration-700 ${
              sceneReady ? "opacity-0" : "opacity-100"
            }`}
          />
        </picture>
      )}

      {/* Real-time Three.js 1080p Full HD 3D Scene */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ contain: "strict", transform: "translateZ(0)" }}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
          sceneReady ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
};
