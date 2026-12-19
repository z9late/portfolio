import { useEffect, useRef } from "react";

const SKYBOUND_SRC = "/hero-skybound.jpg";

// Normalized anchor points mapped directly to /public/hero-skybound.jpg
const LAPTOP = { x: 0.52, y: 0.505, r: 0.085 };
const WINDOWS = [
  { x: 0.3, y: 0.43, r: 0.055 },
  { x: 0.352, y: 0.43, r: 0.055 },
  { x: 0.376, y: 0.432, r: 0.048 },
  { x: 0.44, y: 0.43, r: 0.042 },
  { x: 0.114, y: 0.415, r: 0.068 }, // Left post oil lantern
];
const SMOKE_ORIGIN = { x: 0.402, y: 0.18 };
const SUN_ORIGIN = { x: 0.88, y: 0.36 };

const DUST_MOTES = Array.from({ length: 46 }, (_, i) => ({
  x: ((i * 73.17) % 100) / 100,
  y: ((i * 41.29) % 100) / 100,
  vx: 0.008 + (i % 5) * 0.003,
  vy: -0.006 - (i % 4) * 0.0025,
  r: 0.9 + (i % 4) * 0.55,
  phase: i * 1.13,
  warm: i % 5 !== 0,
}));

const CLOUD_WISPS = Array.from({ length: 6 }, (_, i) => ({
  y: 0.54 + (i % 3) * 0.14 + (i > 2 ? 0.06 : 0),
  x: (i * 0.21) % 1,
  w: 0.42 + (i % 3) * 0.16,
  h: 0.13 + (i % 2) * 0.07,
  speed: 0.011 + (i % 3) * 0.005,
  alpha: 0.055 + (i % 2) * 0.03,
}));

export const SkyboundHeroBg = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.src = SKYBOUND_SRC;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();
    let pointerX = 0.5;
    let pointerY = 0.5;
    let smoothX = 0.5;
    let smoothY = 0.5;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (reducedMotion && img.complete) {
        render(0);
      }
    };

    const render = (t: number) => {
      const w = canvas.width;
      const h = canvas.height;
      if (!img.complete || img.naturalWidth === 0 || w === 0 || h === 0) return;

      const zoom = reducedMotion ? 1.02 : 1.055 + Math.sin(t * 0.22 + 1) * 0.018;
      const driftX = reducedMotion
        ? 0
        : Math.sin(t * 0.19 + 1.4) * 0.012 + (smoothX - 0.5) * -0.022;
      const driftY = reducedMotion
        ? 0
        : Math.cos(t * 0.16 + 0.9) * 0.008 + (smoothY - 0.5) * -0.016;

      // Cover-fit artwork scaled by breathing zoom
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = w / h;
      let dw: number;
      let dh: number;
      if (canvasAspect > imgAspect) {
        dw = w * zoom;
        dh = dw / imgAspect;
      } else {
        dh = h * zoom;
        dw = dh * imgAspect;
      }

      const ox = (w - dw) * 0.5 + driftX * w;
      const oy = (h - dh) * 0.5 + driftY * h;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, ox, oy, dw, dh);

      if (reducedMotion) return;

      const mapPt = (nx: number, ny: number) => ({
        x: ox + nx * dw,
        y: oy + ny * dh,
      });

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // 1. Warm golden-hour atmospheric sheen
      const sun = mapPt(SUN_ORIGIN.x, SUN_ORIGIN.y);
      const sunPulse = 0.85 + 0.15 * Math.sin(t * 0.55);
      const sunGrad = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, dw * 0.62);
      sunGrad.addColorStop(0, `rgba(255, 214, 146, ${0.14 * sunPulse})`);
      sunGrad.addColorStop(0.45, `rgba(232, 174, 108, ${0.06 * sunPulse})`);
      sunGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Drifting layered cloud mist wisps across the horizon sea
      CLOUD_WISPS.forEach((wp, i) => {
        const cx = (((wp.x + t * wp.speed * (i % 2 === 0 ? 1 : 0.72)) % 1.4) - 0.2) * w;
        const cy = (wp.y + Math.sin(t * 0.35 + i) * 0.015) * h;
        const rx = wp.w * w * 0.5;
        const ry = wp.h * h * 0.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, `rgba(248, 224, 182, ${wp.alpha})`);
        g.addColorStop(1, "rgba(248, 224, 182, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 3. Flickering warm tungsten caboose windows & oil lantern
      WINDOWS.forEach((win, i) => {
        const wp = mapPt(win.x, win.y);
        const flicker =
          0.8 + 0.14 * Math.sin(t * 3.1 + i * 2.1) + 0.06 * Math.sin(t * 7.8 + i);
        const rad = dw * win.r;
        const wg = ctx.createRadialGradient(wp.x, wp.y, 0, wp.x, wp.y, rad);
        wg.addColorStop(0, `rgba(255, 198, 108, ${0.42 * flicker})`);
        wg.addColorStop(0.42, `rgba(235, 146, 68, ${0.18 * flicker})`);
        wg.addColorStop(1, "rgba(235, 146, 68, 0)");
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, rad, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Cool cyan-blue laptop screen breathing aura
      const lp = mapPt(LAPTOP.x, LAPTOP.y);
      const laptopPulse =
        0.82 + 0.12 * Math.sin(t * 2.2 + 1) + 0.06 * Math.sin(t * 6.4);
      const lRad = dw * LAPTOP.r;
      const lg = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, lRad);
      lg.addColorStop(0, `rgba(170, 224, 255, ${0.48 * laptopPulse})`);
      lg.addColorStop(0.35, `rgba(88, 172, 255, ${0.22 * laptopPulse})`);
      lg.addColorStop(1, "rgba(56, 132, 255, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, lRad, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 5. Curling stovepipe smoke drifting rightward into the golden wind
      const sp = mapPt(SMOKE_ORIGIN.x, SMOKE_ORIGIN.y);
      const puffs = 11;
      for (let i = 0; i < puffs; i++) {
        const life = (t * 0.22 + i / puffs) % 1;
        const px =
          sp.x + life * dw * 0.15 + Math.sin(life * 7 + t * 1.4 + i) * dw * 0.008;
        const py = sp.y - life * dh * 0.275;
        const pr = dw * (0.015 + life * 0.055);
        const alpha = Math.sin(life * Math.PI) * 0.34 * (1 - life * 0.45);
        const sg = ctx.createRadialGradient(px, py, 0, px, py, pr);
        sg.addColorStop(0, `rgba(238, 224, 200, ${alpha})`);
        sg.addColorStop(1, "rgba(238, 224, 200, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Floating sunlit dust motes / sky embers
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      DUST_MOTES.forEach((m) => {
        const x = (((m.x + t * m.vx) % 1) + 1) % 1 * w;
        const y = ((((m.y + t * m.vy) % 1) + 1) % 1) * h + Math.sin(t * 0.9 + m.phase) * 10;
        const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.8 + m.phase));
        const r = m.r * (w / 960);
        const a = twinkle * 0.52;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = m.warm
          ? `rgba(255, 226, 170, ${a})`
          : `rgba(182, 222, 255, ${a * 0.75})`;
        ctx.fill();
      });
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      time += dt;
      smoothX += (pointerX - smoothX) * 0.07;
      smoothY += (pointerY - smoothY) * 0.07;
      render(time);
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      pointerY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    };

    const onPointerLeave = () => {
      pointerX = 0.5;
      pointerY = 0.5;
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      cancelAnimationFrame(rafId);
      if (reducedMotion) {
        render(0);
      } else {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onImageLoad = () => {
      resize();
      if (reducedMotion) {
        render(0);
      }
    };

    img.addEventListener("load", onImageLoad);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    reducedMotionQuery.addEventListener("change", onMotionChange);

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(resize);
      ro.observe(container);
    } else {
      window.addEventListener("resize", resize);
    }

    resize();
    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      img.removeEventListener("load", onImageLoad);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      if (ro) {
        ro.disconnect();
      } else {
        window.removeEventListener("resize", resize);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Instant paint fallback while canvas initializes */}
      <img
        src={SKYBOUND_SRC}
        alt=""
        aria-hidden="true"
        className="h-full w-full scale-[1.02] object-cover"
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
