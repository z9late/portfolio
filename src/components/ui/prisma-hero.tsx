import { motion, useInView } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { useRef, useState } from "react";
import { PROFILE } from "@/data/portfolio";

/* ---------------- WordsPullUp ---------------- */
interface WordsPullUpProps {
  text: string;
  className?: string;
  showAsterisk?: boolean;
  style?: React.CSSProperties;
}

export const WordsPullUp = ({
  text,
  className = "",
  showAsterisk = false,
  style,
}: WordsPullUpProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const words = text.split(" ");

  return (
    <div ref={ref} className={`inline-flex flex-wrap ${className}`} style={style}>
      {words.map((word, i) => {
        const isLast = i === words.length - 1;
        return (
          <motion.span
            key={i}
            initial={{ y: 20, opacity: 0 }}
            animate={isInView ? { y: 0, opacity: 1 } : {}}
            transition={{
              duration: 0.6,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <section id="top" className="h-screen min-h-[620px] w-full bg-black">
      <div className="relative h-full w-full overflow-hidden rounded-2xl md:rounded-[2rem]">
        {/* Ambient fallback backdrop while video loads */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 40%, rgba(164, 145, 110, 0.28), rgba(14, 14, 12, 0.94) 72%, #000000 100%)",
          }}
        />

        {/* Background video — full luminosity matching reference */}
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260405_170732_8a9ccda6-5cff-4628-b164-059c500a2b41.mp4"
        />

        {/* Film grain noise overlay */}
        <div className="noise-overlay pointer-events-none absolute inset-0 opacity-[0.7] mix-blend-overlay" />

        {/* Subtle editorial gradient overlay matching PrismaHero */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60" />

        {/* Docked Top-Notch Navbar — 5 airy links centered at top edge */}
        <nav
          aria-label="Primary navigation"
          className="absolute left-1/2 top-0 z-20 -translate-x-1/2"
        >
          <div className="hidden items-center gap-6 rounded-b-2xl bg-black px-6 py-2.5 sm:flex md:gap-12 md:rounded-b-3xl md:px-9 lg:gap-14">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="whitespace-nowrap text-xs transition-colors duration-200 md:text-sm"
                style={{ color: "rgba(225, 224, 204, 0.8)" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#E1E0CC")}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "rgba(225, 224, 204, 0.8)")
                }
              >
                {item.label}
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
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E1E0CC]/20 text-[#E1E0CC]"
            >
              {mobileMenuOpen ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Menu className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile dropdown overlay */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute inset-x-4 top-16 z-30 rounded-2xl border border-[#E1E0CC]/15 bg-black/95 p-5 backdrop-blur-xl sm:hidden"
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

        {/* Hero Bottom Content — faithful 12-col Prisma composition */}
        <div className="absolute bottom-0 left-0 right-0 z-10 px-4 pb-3 sm:px-6 md:px-10 md:pb-5">
          <div className="grid grid-cols-12 items-end gap-4">
            <div className="col-span-12 lg:col-span-8">
              <h1
                className="font-normal leading-[0.85] tracking-[-0.07em] text-[18vw] sm:text-[16.5vw] md:text-[15vw] lg:text-[13.6vw] xl:text-[13.4vw] 2xl:text-[13.2vw]"
                style={{ color: "#E1E0CC" }}
              >
                <WordsPullUp text={PROFILE.firstName} showAsterisk />
              </h1>
            </div>

            <div className="col-span-12 flex flex-col gap-5 pb-4 lg:col-span-4 lg:pb-8">
              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: 0.8,
                  delay: 0.5,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="text-xs text-[#E1E0CC]/75 sm:text-sm md:text-base"
                style={{ lineHeight: 1.25 }}
              >
                {PROFILE.manifesto}
              </motion.p>

              <motion.a
                href="#projects"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: 0.8,
                  delay: 0.7,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group inline-flex items-center gap-2 self-start rounded-full bg-[#E1E0CC] py-1 pl-5 pr-1 text-sm font-medium text-black transition-all duration-300 hover:gap-3 sm:text-base"
              >
                Explore work
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black transition-transform duration-300 group-hover:scale-110 sm:h-10 sm:w-10">
                  <ArrowRight
                    className="h-4 w-4"
                    style={{ color: "#E1E0CC" }}
                  />
                </span>
              </motion.a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
