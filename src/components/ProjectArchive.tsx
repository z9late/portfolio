import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Github, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { PROJECTS, ProjectCategory } from "@/data/portfolio";
import { WordsPullUp } from "@/components/ui/prisma-hero";

type FilterOption = "All" | ProjectCategory;

const FILTERS: FilterOption[] = [
  "All",
  "Web & Products",
  "AI & Data",
  "Systems & Hardware",
];

export const ProjectArchive = () => {
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All");
  const [expandedId, setExpandedId] = useState<string | null>("neural-network-scratch");

  const filteredProjects =
    activeFilter === "All"
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === activeFilter);

  return (
    <section id="archive" className="w-full bg-black px-4 py-20 sm:px-6 md:px-10 md:py-28">
      <div className="mx-auto max-w-[1400px]">
        {/* Section Header + Category Filter Pills */}
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-[#E1E0CC]/14 pb-8 lg:flex-row lg:items-end">
          <div>
            <span className="mb-3 block font-mono text-[11px] uppercase tracking-[0.22em] text-[#E1E0CC]/55">
              03 / Complete Engineering Index
            </span>
            <h2 className="text-3xl font-medium leading-[0.98] tracking-[-0.04em] text-[#E1E0CC] sm:text-5xl md:text-6xl">
              <WordsPullUp text="Full Archive" />
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter projects by discipline"
            className="flex flex-wrap gap-2"
          >
            {FILTERS.map((filter) => {
              const count =
                filter === "All"
                  ? PROJECTS.length
                  : PROJECTS.filter((p) => p.category === filter).length;
              const isActive = activeFilter === filter;

              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(filter)}
                  className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? "text-black"
                      : "border border-[#E1E0CC]/15 text-[#E1E0CC]/70 hover:border-[#E1E0CC]/40 hover:text-[#E1E0CC]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="archiveFilterPill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#E1E0CC]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {filter}
                    <span
                      className={`font-mono text-[10px] ${
                        isActive ? "text-black/65" : "text-[#E1E0CC]/40"
                      }`}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Table Column Labels (Desktop) */}
        <div className="hidden grid-cols-12 gap-4 border-b border-[#E1E0CC]/10 px-4 pb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/40 md:grid">
          <div className="col-span-1">No.</div>
          <div className="col-span-4">Project</div>
          <div className="col-span-3">Discipline</div>
          <div className="col-span-2">Key Signal</div>
          <div className="col-span-1">Year</div>
          <div className="col-span-1 text-right">Detail</div>
        </div>

        {/* Expandable Rows */}
        <div className="divide-y divide-[#E1E0CC]/10 border-b border-[#E1E0CC]/10">
          {filteredProjects.map((project) => {
            const isOpen = expandedId === project.id;

            return (
              <div key={project.id} className="transition-colors hover:bg-[#0D0D0B]/80">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : project.id)}
                  aria-expanded={isOpen}
                  className="grid w-full grid-cols-12 items-center gap-3 px-2 py-5 text-left sm:px-4 md:gap-4"
                >
                  <div className="col-span-2 font-mono text-xs text-[#E1E0CC]/45 md:col-span-1">
                    {project.index}
                  </div>

                  <div className="col-span-8 md:col-span-4">
                    <div className="text-base font-medium tracking-[-0.02em] text-[#E1E0CC] sm:text-lg">
                      {project.title}
                    </div>
                    <div className="text-xs text-[#E1E0CC]/55">{project.subtitle}</div>
                  </div>

                  <div className="hidden font-mono text-[11px] text-[#E1E0CC]/65 md:col-span-3 md:block">
                    {project.category}
                  </div>

                  <div className="hidden font-mono text-[11px] text-[#E1E0CC]/80 md:col-span-2 md:block">
                    {project.metric}
                  </div>

                  <div className="hidden font-mono text-xs text-[#E1E0CC]/50 md:col-span-1 md:block">
                    {project.year}
                  </div>

                  <div className="col-span-2 flex justify-end md:col-span-1">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                        isOpen
                          ? "border-[#E1E0CC] bg-[#E1E0CC] text-black"
                          : "border-[#E1E0CC]/20 text-[#E1E0CC]/70"
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="h-3.5 w-3.5" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-12 gap-6 px-4 pb-7 pt-2">
                        <div className="col-span-12 md:col-span-6 md:col-start-2">
                          <p className="mb-4 text-sm leading-relaxed text-[#E1E0CC]/75">
                            {project.summary}
                          </p>
                          <ul className="space-y-1.5 text-xs leading-relaxed text-[#E1E0CC]/60">
                            {project.highlights.map((item) => (
                              <li key={item} className="flex items-start gap-2.5">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#E1E0CC]/55" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="col-span-12 flex flex-col justify-between gap-5 md:col-span-4 md:col-start-9">
                          <div>
                            <span className="mb-2.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-[#E1E0CC]/45">
                              Stack & Status — {project.status}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {project.stack.map((tech) => (
                                <span
                                  key={tech}
                                  className="rounded-full border border-[#E1E0CC]/15 bg-[#121210] px-2.5 py-1 font-mono text-[10px] text-[#E1E0CC]/80"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2.5">
                            {project.liveUrl && (
                              <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#E1E0CC] px-4 py-2 text-xs font-medium text-black transition-transform hover:scale-[1.02]"
                              >
                                Live Demo
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {project.githubUrl && (
                              <a
                                href={project.githubUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E0CC]/25 px-4 py-2 font-mono text-[11px] text-[#E1E0CC]/85 transition-colors hover:border-[#E1E0CC]/60 hover:text-[#E1E0CC]"
                              >
                                <Github className="h-3.5 w-3.5" />
                                Repository
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
