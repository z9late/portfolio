import { motion } from "framer-motion";
import { PROFILE, SKILL_GROUPS, TOOLKIT_TAGS } from "@/data/portfolio";
import { WordsPullUpMultiStyle } from "@/components/ui/prisma-hero";

export const StorySection = () => {
  return (
    <section id="story" className="w-full overflow-x-clip bg-black px-4 py-20 sm:px-6 md:px-10 md:py-28">
      <div className="mx-auto max-w-[1400px]">
        {/* Section Eyebrow */}
        <div className="mb-10 flex items-center justify-between border-b border-[#E1E0CC]/14 pb-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#E1E0CC]/55">
            01 / Our Story — About
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#E1E0CC]/45">
            {PROFILE.handle} · {PROFILE.location}
          </span>
        </div>

        {/* Expressive Editorial Statement */}
        <div className="mb-16 max-w-5xl md:mb-24">
          <h2 className="text-3xl font-normal leading-[1.08] tracking-[-0.035em] text-[#E1E0CC] sm:text-5xl md:text-6xl lg:text-[4.25rem]">
            <WordsPullUpMultiStyle
              segments={[
                { text: "Engineering systems that unite" },
                {
                  text: "hardware precision",
                  className: "font-serif italic font-normal text-[#E1E0CC]",
                },
                { text: "with" },
                {
                  text: "expressive software.",
                  className: "font-serif italic font-normal text-[#C4C1A4]",
                },
              ]}
            />
          </h2>
        </div>

        {/* 12-Col Editorial Bio & Capabilities */}
        <div className="grid grid-cols-12 gap-10 lg:gap-16">
          {/* Left 5 cols: narrative + stats */}
          <div className="col-span-12 flex flex-col justify-between gap-10 lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5 text-sm leading-relaxed text-[#E1E0CC]/72 sm:text-base"
            >
              <p>
                I&apos;m <span className="text-[#E1E0CC] font-medium">{PROFILE.fullName}</span>, a
                Computer Engineering student driven by how low-level systems and modern web
                interfaces reinforce each other.
              </p>
              <p>
                My recent work ranges from interactive 3D architectural websites and offline-first
                performance trackers to pure-NumPy neural networks, BERT sentiment pipelines, and
                5-stage pipelined RISC-V simulators.
              </p>
              <p>
                Whether writing C++ for microcontrollers or polishing 60fps browser animations, I
                focus on clarity, speed, and software that feels intentional down to every detail.
              </p>
            </motion.div>

            {/* Architectural Stats Row */}
            <div className="grid grid-cols-3 gap-4 border-t border-[#E1E0CC]/14 pt-6">
              {PROFILE.stats.map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: idx * 0.08 }}
                  className="flex flex-col gap-1"
                >
                  <span className="text-3xl font-medium tracking-[-0.04em] text-[#E1E0CC] sm:text-4xl">
                    {stat.value}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E1E0CC]/50">
                    {stat.label}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right 7 cols: Discipline bars + toolkit */}
          <div className="col-span-12 flex flex-col gap-10 lg:col-span-7">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
              {SKILL_GROUPS.map((group) => (
                <div
                  key={group.label}
                  className="relative overflow-hidden rounded-2xl border border-[#E1E0CC]/12 bg-[#0B0B0A] p-6"
                >
                  <div className="noise-overlay pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay" />
                  <div className="relative z-10">
                    <div className="mb-6 flex items-center justify-between">
                      <span className="text-sm font-medium text-[#E1E0CC]">{group.label}</span>
                      <span className="font-mono text-[11px] text-[#E1E0CC]/40">{group.code}</span>
                    </div>

                    <div className="space-y-4">
                      {group.items.map((skill) => (
                        <div key={skill.name}>
                          <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="text-[#E1E0CC]/80">{skill.name}</span>
                            <span className="font-mono text-[11px] text-[#E1E0CC]/45">
                              {skill.level}%
                            </span>
                          </div>
                          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#E1E0CC]/12">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              whileInView={{ scaleX: skill.level / 100 }}
                              viewport={{ once: true, margin: "-40px" }}
                              transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                              className="h-full w-full origin-left bg-[#E1E0CC]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Toolkit Strip */}
            <div className="rounded-2xl border border-[#E1E0CC]/12 bg-[#0B0B0A] p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/50">
                  Tools, Frameworks & Hardware Stack
                </span>
                <span className="font-mono text-[10px] text-[#E1E0CC]/35">
                  {TOOLKIT_TAGS.length} Technologies
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {TOOLKIT_TAGS.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#E1E0CC]/14 bg-black/60 px-3 py-1 font-mono text-[11px] text-[#E1E0CC]/75 transition-colors hover:border-[#E1E0CC]/45 hover:text-[#E1E0CC]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
