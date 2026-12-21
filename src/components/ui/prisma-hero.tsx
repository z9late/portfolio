import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Layers, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SkyboundHero3D } from "@/components/ui/skybound-hero-3d";
import { PROFILE } from "@/data/portfolio";

/* ---------------- WordsPullUp ---------------- */
interface WordsPullUpProps {
  text: string;
  className?: string;
  showAsterisk?: boolean;
  immediate?: boolean;
  style?: React.CSSProperties;
}

export const WordsPullUp = ({
  text,
  className = "",
  showAsterisk = false,
  immediate = false,
  style,
}: WordsPullUpProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const shouldReveal = immediate || isInView;
  const words = text.split(" ");

  return (
    <div ref={ref} className={`inline-flex flex-wrap ${className}`} style={style}>
      {words.map((word, i) => {
        const isLast = i === words.length - 1;
        return (
          <motion.span
            key={i}
            initial={{ y: 26, opacity: 0 }}
            animate={shouldReveal ? { y: 0, opacity: 1 } : {}}
            transition={{
              duration: 0.72,
              delay: i * 0.08,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative inline-block"
            style={{ marginRight: isLast ? 0 : "0.25em" }}
          >
            {word}
            {showAsterisk && isLast && (
              <span className="absolute -right-[0.34em] top-[0.18em] text-[0.31em] font-normal leading-none">
                *
              </span>
            )}
          </motion.span>
        );
      })}
    </div>
  );
};

/* ---------------- WordsPullUpMultiStyle ---------------- */
interface Segment {
  text: string;
  className?: string;
}

interface WordsPullUpMultiStyleProps {
  segments: Segment[];
  className?: string;
  style?: React.CSSProperties;
}

export const WordsPullUpMultiStyle = ({
  segments,
  className = "",
  style,
}: WordsPullUpMultiStyleProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });

  const words: { word: string; className?: string }[] = [];
  segments.forEach((seg) => {
    seg.text.split(" ").forEach((w) => {
      if (w) words.push({ word: w, className: seg.className });
    });
  });

  return (
    <div
      ref={ref}
      className={`inline-flex flex-wrap ${className}`}
      style={style}
    >
      {words.map((w, i) => (
        <motion.span
          key={i}
          initial={{ y: 20, opacity: 0 }}
          animate={isInView ? { y: 0, opacity: 1 } : {}}
          transition={{
            duration: 0.6,
            delay: i * 0.06,
            ease: [0.16, 1, 0.3, 1],
          }}
          className={`inline-block ${w.className ?? ""}`}
          style={{ marginRight: "0.25em" }}
        >
          {w.word}
        </motion.span>
      ))}
    </div>
  );
};

/* ---------------- Hero ---------------- */
const navItems = [
  { label: "Our story", href: "#story" },
  { label: "Projects", href: "#projects" },
  { label: "Archive", href: "#archive" },
  { label: "Lab", href: "#lab" },
  { label: "Inquiries", href: "#contact" },
];

export const PrismaHero = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [immersiveDepth, setImmersiveDepth] = useState(true);
  const immersiveDepthRef = useRef(immersiveDepth);
  const lastNormalizedRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const reducedMotionRef = useRef(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // Scroll-linked foreground lift & fade while keeping manifesto inside bottom obsidian scrim
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.62], [1, 0]);

  // Subtle counter-parallax 3D perspective for the foreground editorial typography
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 24, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 24, mass: 0.5 });

  const titleX = useTransform(smoothX, [-1, 1], [10, -10]);
  const titleY = useTransform(smoothY, [-1, 1], [6, -6]);
  const titleRotateY = useTransform(smoothX, [-1, 1], [-1.8, 1.8]);
  const titleRotateX = useTransform(smoothY, [-1, 1], [1.4, -1.4]);

  useEffect(() => {
    immersiveDepthRef.current = immersiveDepth;
    if (reducedMotionRef.current) return;
    const mult = immersiveDepth ? 1 : 0.3;
    pointerX.set(lastNormalizedRef.current.x * mult);
    pointerY.set(lastNormalizedRef.current.y * mult);
  }, [immersiveDepth, pointerX, pointerY]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mediaQuery.matches;

    let isVisible = true;
    const cachedBounds = { left: 0, docTop: 0, width: 0, height: 0 };

    const updateBounds = () => {
      const rect = el.getBoundingClientRect();
      cachedBounds.left = rect.left;
      cachedBounds.docTop = rect.top + window.scrollY;
      cachedBounds.width = rect.width;
      cachedBounds.height = rect.height;
    };

    const resetPointer = () => {
      lastNormalizedRef.current.x = 0;
      lastNormalizedRef.current.y = 0;
      pointerX.set(0);
      pointerY.set(0);
    };

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      if (e.matches) {
        resetPointer();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (
        e.pointerType !== "mouse" ||
        reducedMotionRef.current ||
        !isVisible ||
        document.hidden
      ) {
        return;
      }
      if (cachedBounds.width <= 0 || cachedBounds.height <= 0) return;

      const nx = Math.max(
        -1,
        Math.min(1, ((e.clientX - cachedBounds.left) / cachedBounds.width) * 2 - 1),
      );
      const ny = Math.max(
        -1,
        Math.min(
          1,
          ((e.clientY + window.scrollY - cachedBounds.docTop) / cachedBounds.height) *
            2 -
            1,
        ),
      );
      lastNormalizedRef.current.x = nx;
      lastNormalizedRef.current.y = ny;

      const mult = immersiveDepthRef.current ? 1 : 0.3;
      pointerX.set(nx * mult);
      pointerY.set(ny * mult);
    };

    updateBounds();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateBounds)
        : null;
    resizeObserver?.observe(el);

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              isVisible = entry.isIntersecting;
              if (isVisible) {
                updateBounds();
              } else {
                resetPointer();
              }
            },
            { threshold: 0 },
          )
        : null;
    intersectionObserver?.observe(el);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", updateBounds, { passive: true });
    document.addEventListener("mouseleave", resetPointer);
    mediaQuery.addEventListener("change", onReducedMotionChange);

    return () => {
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", updateBounds);
      document.removeEventListener("mouseleave", resetPointer);
      mediaQuery.removeEventListener("change", onReducedMotionChange);
    };
  }, [pointerX, pointerY]);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="h-svh min-h-[600px] w-full bg-black"
    >
      <div className="relative h-full w-full overflow-hidden rounded-2xl md:rounded-[2rem]">
        {/* Ambient fallback backdrop while 1080p 3D scene mounts */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 40%, rgba(164, 145, 110, 0.24), rgba(12, 12, 10, 0.96) 72%, #000000 100%)",
          }}
        />

        {/* Real-Time Three.js 1080p Full HD 3D Skybound Caboose Scene */}
        <SkyboundHero3D
          scrollProgress={scrollYProgress}
          depthIntensity={immersiveDepth ? 1.0 : 0.35}
        />

        {/* Editorial contrast gradient protecting nav & bottom typography */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/32 via-transparent to-black/78" />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%]"
          style={{
            background:
              "radial-gradient(ellipse 65% 90% at 82% 100%, rgba(0, 0, 0, 0.62) 0%, rgba(0, 0, 0, 0.22) 55%, rgba(0, 0, 0, 0) 100%)",
          }}
        />

        {/* Docked Top-Notch Navbar — 5 airy links centered at top edge */}
        <motion.nav
          aria-label="Primary navigation"
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-1/2 top-0 z-20 -translate-x-1/2"
        >
          <div className="hidden items-center gap-6 rounded-b-2xl bg-black px-6 py-2.5 sm:flex md:gap-12 md:rounded-b-3xl md:px-9 lg:gap-14">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="group relative whitespace-nowrap text-xs text-[#E1E0CC]/80 transition-colors duration-200 hover:text-[#E1E0CC] md:text-sm"
              >
                {item.label}
                <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[#E1E0CC]/70 transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </a>
            ))}
          </div>

          {/* Mobile compact notch trigger */}
          <div className="flex items-center gap-4 rounded-b-2xl bg-black px-5 py-2.5 sm:hidden">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#E1E0CC]/85">
              Abdulaziz*
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E1E0CC]/20 text-[#E1E0CC]"
            >
              {mobileMenuOpen ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Menu className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </motion.nav>

        {/* Quiet Editorial 3D Depth Control (top-right, desktop) */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="absolute right-4 top-4 z-20 hidden sm:block md:right-7 md:top-5"
        >
          <button
            id="hero-3d-depth-toggle"
            type="button"
            onClick={() => setImmersiveDepth((v) => !v)}
            title="Toggle 3D camera parallax depth"
            className="inline-flex items-center gap-2 rounded-full border border-[#E1E0CC]/18 bg-black/82 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E1E0CC]/80 transition-colors duration-200 hover:border-[#E1E0CC]/35 hover:bg-black/92 hover:text-[#E1E0CC]"
          >
            <Layers className="h-3 w-3 text-[#E1E0CC]/70" />
            <span>3D {immersiveDepth ? "Full" : "Calm"}</span>
          </button>
        </motion.div>

        {/* Mobile dropdown overlay */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-4 top-16 z-30 rounded-2xl border border-[#E1E0CC]/15 bg-black/95 p-5 sm:hidden"
            >
              <div className="flex flex-col gap-3">
                {navItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between border-b border-[#E1E0CC]/10 pb-2.5 text-base text-[#E1E0CC]/90 last:border-0 last:pb-0"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E1E0CC]/50" />
                  </a>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Bottom Content — 12-col Prisma composition with subtle 3D depth & scroll lift */}
        <motion.div
          style={{
            y: contentY,
            opacity: contentOpacity,
            perspective: 1200,
          }}
          className="absolute bottom-0 left-0 right-0 z-10 px-4 pb-4 sm:px-6 md:px-10 md:pb-6"
        >
          <motion.div
            style={{
              x: titleX,
              y: titleY,
              rotateX: titleRotateX,
              rotateY: titleRotateY,
            }}
            className="grid grid-cols-12 items-end gap-4"
          >
            <div className="col-span-12 lg:col-span-8">
              <h1
                className="font-normal leading-[0.85] tracking-[-0.07em] text-[16.5vw] [text-shadow:0_8px_28px_rgba(0,0,0,0.48)] md:text-[15vw] lg:text-[13.6vw] xl:text-[13.4vw] 2xl:text-[13.2vw]"
                style={{ color: "#E1E0CC" }}
              >
                <WordsPullUp text={PROFILE.firstName} showAsterisk immediate />
              </h1>
            </div>

            <div className="col-span-12 flex flex-col gap-5 pb-4 lg:col-span-4 lg:pb-8">
              <motion.p
                initial={{ y: 22, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: 0.85,
                  delay: 0.45,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="text-xs text-[#E1E0CC]/82 [text-shadow:0_1px_12px_rgba(0,0,0,0.68)] sm:text-sm md:text-base"
                style={{ lineHeight: 1.28 }}
              >
                {PROFILE.manifesto}
              </motion.p>

              <motion.a
                id="hero-explore-work-cta"
                href="#projects"
                initial={{ y: 22, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: 0.85,
                  delay: 0.65,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group inline-flex items-center gap-2 self-start rounded-full bg-[#E1E0CC] py-1 pl-5 pr-1 text-sm font-medium text-black shadow-[0_10px_32px_rgba(0,0,0,0.45)] transition-[transform,box-shadow] duration-300 hover:scale-[1.02] hover:shadow-[0_14px_40px_rgba(0,0,0,0.65)] sm:text-base"
              >
                Explore work
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black transition-transform duration-300 group-hover:scale-110 sm:h-10 sm:w-10">
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    style={{ color: "#E1E0CC" }}
                  />
                </span>
              </motion.a>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
