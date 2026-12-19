import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Github } from "lucide-react";
import { PROJECTS, ProjectItem } from "@/data/portfolio";
import { WordsPullUp } from "@/components/ui/prisma-hero";

const FeaturedCard = ({
  project,
  wide = false,
}: {
  project: ProjectItem;
  wide?: boolean;
}) => {
  const primaryHref = project.liveUrl ?? project.githubUrl ?? "#archive";
  const primaryLabel = project.liveUrl ? "Visit live site" : "View on GitHub";

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      className={`group relative overflow-hidden rounded-2xl border border-[#E1E0CC]/14 bg-[#0B0B0A] transition-colors duration-500 hover:border-[#E1E0CC]/32 md:rounded-[1.75rem] ${
        wide ? "col-span-12" : "col-span-12 lg:col-span-6"
      }`}
    >
      <div className="noise-overlay pointer-events-none absolute inset-0 z-10 opacity-20 mix-blend-overlay" />

      <div
        className={`grid h-full ${
          wide ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"
        }`}
      >
        {/* Visual Preview Frame */}
        <div
          className={`relative overflow-hidden bg-[#121210] ${
            wide
              ? "aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[430px]"
              : "aspect-[16/10]"
          }`}
        >
          {project.image && (
            <img
              src={project.image}
              alt={`${project.title} — ${project.subtitle}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
            />
          )}
          <div className="editorial-vignette pointer-events-none absolute inset-0" />

          {/* Floating Metadata Overlay */}
          <div className="absolute inset-x-4 top-4 z-10 flex items-center justify-between">
            <span className="rounded-full border border-[#E1E0CC]/20 bg-black/70 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#E1E0CC] backdrop-blur-md">
              {project.index} / {project.year}
            </span>
            <span className="rounded-full border border-[#E1E0CC]/20 bg-black/70 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E1E0CC]/85 backdrop-blur-md">
              {project.metric}
            </span>
          </div>
        </div>

        {/* Editorial Case Study Info */}
        <div
          className={`relative z-20 flex flex-col justify-between gap-6 p-6 sm:p-8 ${
            wide ? "lg:col-span-5 lg:p-10" : ""
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/50">
                {project.category} · {project.status}
              </span>
            </div>

            <div>
              <h3 className="text-2xl font-medium tracking-[-0.03em] text-[#E1E0CC] sm:text-3xl">
                {project.title}
              </h3>
              <p className="mt-1 font-serif text-lg italic text-[#E1E0CC]/65">
                {project.subtitle}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#E1E0CC]/72">
              {project.summary}
            </p>

            {/* Key engineering highlights */}
            <ul className="space-y-2 border-t border-[#E1E0CC]/10 pt-4 text-xs leading-relaxed text-[#E1E0CC]/62">
              {project.highlights.slice(0, wide ? 3 : 2).map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#E1E0CC]/60" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5 pt-2">
            {/* Stack pills */}
            <div className="flex flex-wrap gap-1.5">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-[#E1E0CC]/14 bg-black/50 px-2.5 py-1 font-mono text-[10px] text-[#E1E0CC]/75"
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* Prisma-style Action Row */}
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={primaryHref}
                target="_blank"
                rel="noreferrer"
                className="group/btn inline-flex items-center gap-2 rounded-full bg-[#E1E0CC] py-1 pl-4 pr-1 text-xs font-medium text-black transition-all duration-300 hover:gap-3 sm:text-sm"
              >
                {primaryLabel}
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black transition-transform duration-300 group-hover/btn:scale-105">
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#E1E0CC]" />
                </span>
              </a>

              {project.githubUrl && project.liveUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E0CC]/20 px-4 py-2 font-mono text-[11px] text-[#E1E0CC]/80 transition-colors hover:border-[#E1E0CC]/50 hover:text-[#E1E0CC]"
                >
                  <Github className="h-3.5 w-3.5" />
                  Source
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
};

export const FeaturedProjects = () => {
  const featured = PROJECTS.filter((p) => p.featured);
  const [heroWork, ...restWorks] = featured;

  return (
    <section id="projects" className="w-full bg-black px-4 py-20 sm:px-6 md:px-10 md:py-28">
      <div className="mx-auto max-w-[1400px]">
        {/* Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 border-b border-[#E1E0CC]/14 pb-8 md:flex-row md:items-end">
          <div>
            <span className="mb-3 block font-mono text-[11px] uppercase tracking-[0.22em] text-[#E1E0CC]/55">
              02 / Latest Shipped Work
            </span>
            <h2 className="text-4xl font-medium leading-[0.95] tracking-[-0.045em] text-[#E1E0CC] sm:text-6xl md:text-7xl">
              <WordsPullUp text="Selected Works" showAsterisk />
            </h2>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <p className="max-w-sm text-sm text-[#E1E0CC]/65 md:text-right">
              Recent deployments and open-source applications shipped across Next.js, React 19,
              TypeScript, and zero-dependency web architectures.
            </p>
            <a
              href="#archive"
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#E1E0CC]/80 transition-colors hover:text-[#E1E0CC]"
            >
              Browse all {PROJECTS.length} builds
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Grid: 1 full-width flagship + editorial cards */}
        <div className="grid grid-cols-12 gap-5 md:gap-6">
          {heroWork && <FeaturedCard project={heroWork} wide />}
          {restWorks.map((project, idx) => (
            <FeaturedCard
              key={project.id}
              project={project}
              wide={restWorks.length % 2 === 1 && idx === restWorks.length - 1}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
