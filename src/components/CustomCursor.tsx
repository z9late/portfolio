import { useEffect, useRef, useState } from "react";

const INTERACTIVE_SELECTOR = "a, button, input, textarea, [role='tab']";

export const CustomCursor = () => {
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const fineQuery = window.matchMedia("(pointer: fine)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");

    const isMouseDevice = () => fineQuery.matches && !coarseQuery.matches;
    if (!isMouseDevice()) {
      setEnabled(false);
      return;
    }

    setEnabled(true);

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let ringScale = 1;
    let targetScale = 1;
    let rafId = 0;
    let lastTs = 0;
    let isVisible = false;
    let isHovering = false;
    let lastTarget: EventTarget | null = null;

    const applyTransform = () => {
      const el = ringRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;
      const factor = 1 - Math.exp(-16 * dt);

      ringX += (mouseX - ringX) * factor;
      ringY += (mouseY - ringY) * factor;
      ringScale += (targetScale - ringScale) * factor;

      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      const ds = targetScale - ringScale;
      const settled = Math.hypot(dx, dy) < 0.15 && Math.abs(ds) < 0.005;

      if (settled) {
        ringX = mouseX;
        ringY = mouseY;
        ringScale = targetScale;
      }

      applyTransform();

      if (settled) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== 0 || document.hidden) return;
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const hideCursor = () => {
      if (isVisible) {
        isVisible = false;
        setVisible(false);
      }
      if (isHovering) {
        isHovering = false;
        setHovering(false);
      }
      targetScale = 1;
      ringScale = 1;
      lastTarget = null;
      stopLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        hideCursor();
        return;
      }

      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisible) {
        isVisible = true;
        ringX = mouseX;
        ringY = mouseY;
        applyTransform();
        setVisible(true);
      }

      if (e.target !== lastTarget) {
        lastTarget = e.target;
        const target = e.target as HTMLElement | null;
        const nextHovering = Boolean(target?.closest(INTERACTIVE_SELECTOR));
        if (nextHovering !== isHovering) {
          isHovering = nextHovering;
          targetScale = nextHovering ? 1.5 : 1;
          setHovering(nextHovering);
        }
      }

      startLoop();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      }
    };

    const onPointerCapabilityChange = () => {
      if (!isMouseDevice()) {
        hideCursor();
        setEnabled(false);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", hideCursor);
    window.addEventListener("blur", hideCursor);
    document.addEventListener("visibilitychange", onVisibilityChange);
    fineQuery.addEventListener("change", onPointerCapabilityChange);
    coarseQuery.addEventListener("change", onPointerCapabilityChange);

    return () => {
      stopLoop();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", hideCursor);
      window.removeEventListener("blur", hideCursor);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      fineQuery.removeEventListener("change", onPointerCapabilityChange);
      coarseQuery.removeEventListener("change", onPointerCapabilityChange);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      style={{ willChange: "transform" }}
      className={`pointer-events-none fixed left-0 top-0 z-50 hidden h-8 w-8 rounded-full border transition-[opacity,border-color] duration-200 md:block ${
        visible ? "opacity-100" : "opacity-0"
      } ${hovering ? "border-[#E1E0CC]/80" : "border-[#E1E0CC]/45"}`}
    />
  );
};
