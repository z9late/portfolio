import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { PROFILE } from "@/data/portfolio";

const links = [
  { label: "Story", href: "#story", mobile: true },
  { label: "Projects", href: "#projects", mobile: true },
  { label: "Archive", href: "#archive", mobile: false },
  { label: "Lab", href: "#lab", mobile: true },
  { label: "Journey", href: "#journey", mobile: false },
  { label: "Contact", href: "#contact", mobile: true },
];

export const FloatingNav = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("top");
    if (hero && typeof IntersectionObserver !== "undefined") {
      const observer = new IntersectionObserver(
        ([entry]) => {
          setVisible(!entry.isIntersecting);
        },
        { threshold: 0.05 },
      );
      observer.observe(hero);
      return () => observer.disconnect();
    }

    const onScroll = () => {
      setVisible(window.scrollY > window.innerHeight * 0.95);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.header
          initial={{ y: -28, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -24, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="fixed left-1/2 top-4 z-40 -translate-x-1/2"
        >
          <nav
            aria-label="Floating navigation"
            className="flex items-center gap-1 rounded-full border border-[#E1E0CC]/16 bg-black/92 px-2.5 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] sm:gap-2 sm:px-3"
          >
            <a
              href="#top"
              className="rounded-full px-3 py-1 font-mono text-[11px] font-medium tracking-[0.12em] text-[#E1E0CC] transition-opacity hover:opacity-80"
            >
              A*
            </a>

            <div className="hidden h-3.5 w-px bg-[#E1E0CC]/15 sm:block" />

            <div className="flex items-center gap-0.5 sm:gap-1">
              {links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className={`${
                    link.mobile ? "inline-flex" : "hidden sm:inline-flex"
                  } rounded-full px-2.5 py-1 text-[11px] text-[#E1E0CC]/70 transition-colors hover:bg-[#E1E0CC]/10 hover:text-[#E1E0CC] sm:px-3 sm:text-xs`}
                >
                  {link.label}
                </a>
              ))}
            </div>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 rounded-full bg-[#E1E0CC] px-3 py-1 text-xs font-medium text-black transition-transform hover:scale-[1.03] md:inline-flex"
            >
              GitHub
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </nav>
        </motion.header>
      )}
    </AnimatePresence>
  );
};
