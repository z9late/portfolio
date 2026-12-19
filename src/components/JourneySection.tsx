import { motion } from "framer-motion";
import { JOURNEY } from "@/data/portfolio";
import { WordsPullUp } from "@/components/ui/prisma-hero";

export const JourneySection = () => {
  return (
    <section id="journey" className="w-full bg-black px-4 py-20 sm:px-6 md:px-10 md:py-28">
      <div className="mx-auto max-w-[1400px]">
        {/* Header */}
        <div className="mb-12 flex flex-col justify-between gap-4 border-b border-[#E1E0CC]/14 pb-8 md:flex-row md:items-end">
          <div>
            <span className="mb-3 block font-mono text-[11px] uppercase tracking-[0.22em] text-[#E1E0CC]/55">
              05 / Timeline & Foundation
            </span>
            <h2 className="text-3xl font-medium leading-[0.98] tracking-[-0.04em] text-[#E1E0CC] sm:text-5xl md:text-6xl">
              <WordsPullUp text="Engineering Journey" />
            </h2>
          </div>

          <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#E1E0CC]/45">
            2023 — 2026
          </span>
        </div>

        {/* Architectural Timeline Rows */}
        <div className="divide-y divide-[#E1E0CC]/12 border-b border-[#E1E0CC]/12">
          {JOURNEY.map((item, idx) => (
            <motion.div
              key={item.role}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.65, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-12 gap-5 py-8 md:gap-8 md:py-10"
            >
              <div className="col-span-12 md:col-span-3">
                <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#E1E0CC]">
                  {item.year}
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.15em] text-[#E1E0CC]/45">
                  {item.period}
                </div>
              </div>

              <div className="col-span-12 md:col-span-4">
                <h3 className="text-xl font-medium tracking-[-0.025em] text-[#E1E0CC] sm:text-2xl">
                  {item.role}
                </h3>
                <p className="mt-1 font-serif text-base italic text-[#E1E0CC]/65">
                  {item.organization}
                </p>
              </div>

              <div className="col-span-12 space-y-4 md:col-span-5">
                <p className="text-sm leading-relaxed text-[#E1E0CC]/72">
                  {item.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#E1E0CC]/14 bg-[#0D0D0B] px-2.5 py-1 font-mono text-[10px] text-[#E1E0CC]/70"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
