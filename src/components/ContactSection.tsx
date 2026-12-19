import { motion } from "framer-motion";
import { ArrowRight, ArrowUp, ArrowUpRight, Check, Github } from "lucide-react";
import { FormEvent, useState } from "react";
import { PROFILE } from "@/data/portfolio";
import { WordsPullUp } from "@/components/ui/prisma-hero";

export const ContactSection = () => {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <footer id="contact" className="w-full bg-black p-2 pb-6 sm:p-3 md:p-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#E1E0CC]/14 bg-[#0B0B0A] px-5 py-14 sm:px-8 sm:py-20 md:rounded-[2rem] md:px-12 md:py-24">
        {/* Noise texture + subtle warm top radiance */}
        <div className="noise-overlay pointer-events-none absolute inset-0 opacity-35 mix-blend-overlay" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 55% at 85% 15%, rgba(225, 224, 204, 0.08), transparent 65%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1320px]">
          <div className="mb-12 flex items-center justify-between border-b border-[#E1E0CC]/14 pb-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#E1E0CC]/55">
              06 / Inquiries & Collaboration
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#E1E0CC]/55">
              Open for Projects & Internships
            </span>
          </div>

          <div className="grid grid-cols-12 gap-12 lg:gap-16">
            {/* Left 6 cols: Monumental CTA + Direct Channels */}
            <div className="col-span-12 flex flex-col justify-between gap-10 lg:col-span-6">
              <div>
                <h2 className="text-5xl font-medium leading-[0.88] tracking-[-0.055em] text-[#E1E0CC] sm:text-7xl md:text-[5.5rem]">
                  <WordsPullUp text="Let's build" showAsterisk />
                </h2>
                <p className="mt-6 max-w-md text-sm leading-relaxed text-[#E1E0CC]/70 sm:text-base">
                  Whether it&apos;s a full-stack web product, interactive 3D showcase, or an
                  embedded/ML engineering collaboration — reach out and let&apos;s talk.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-2xl border border-[#E1E0CC]/14 bg-black/55 px-5 py-4 transition-colors hover:border-[#E1E0CC]/45"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E1E0CC]/18 bg-[#121210] text-[#E1E0CC]">
                      <Github className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E1E0CC]/45">
                        GitHub
                      </div>
                      <div className="text-sm font-medium text-[#E1E0CC]">
                        github.com/z9late
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#E1E0CC]/50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#E1E0CC]" />
                </a>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <a
                    href="https://ideal-home-site-one.vercel.app"
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between rounded-2xl border border-[#E1E0CC]/14 bg-black/45 px-5 py-3.5 transition-colors hover:border-[#E1E0CC]/40"
                  >
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E1E0CC]/45">
                        Live Deployment
                      </div>
                      <div className="text-xs font-medium text-[#E1E0CC]">
                        Ideal Home Prefab
                      </div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#E1E0CC]/50 transition-colors group-hover:text-[#E1E0CC]" />
                  </a>

                  <a
                    href="https://workout-app-iota-woad.vercel.app"
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between rounded-2xl border border-[#E1E0CC]/14 bg-black/45 px-5 py-3.5 transition-colors hover:border-[#E1E0CC]/40"
                  >
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E1E0CC]/45">
                        Live Deployment
                      </div>
                      <div className="text-xs font-medium text-[#E1E0CC]">
                        GRIND Tracker
                      </div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#E1E0CC]/50 transition-colors group-hover:text-[#E1E0CC]" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right 6 cols: Interactive Contact Form */}
            <div className="col-span-12 lg:col-span-6">
              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex h-full min-h-[320px] flex-col items-start justify-center gap-4 rounded-2xl border border-[#E1E0CC]/25 bg-black/60 p-8"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E1E0CC] text-black">
                    <Check className="h-5 w-5" />
                  </span>
                  <h3 className="text-2xl font-medium tracking-[-0.03em] text-[#E1E0CC]">
                    Message noted, {name}.
                  </h3>
                  <p className="max-w-md text-sm leading-relaxed text-[#E1E0CC]/70">
                    Thanks for reaching out. You can also connect directly on GitHub (
                    <a
                      href={PROFILE.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline decoration-[#E1E0CC]/40 underline-offset-4 hover:text-[#E1E0CC]"
                    >
                      @z9late
                    </a>
                    ) for fast code or project discussions.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName("");
                      setEmail("");
                      setMessage("");
                    }}
                    className="mt-2 rounded-full border border-[#E1E0CC]/25 px-4 py-2 font-mono text-xs text-[#E1E0CC] transition-colors hover:bg-[#E1E0CC] hover:text-black"
                  >
                    Send another note
                  </button>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="space-y-4 rounded-2xl border border-[#E1E0CC]/14 bg-black/55 p-6 sm:p-8"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/50"
                      >
                        Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full rounded-xl border border-[#E1E0CC]/15 bg-[#0D0D0B] px-4 py-3 text-sm text-[#E1E0CC] placeholder:text-[#E1E0CC]/30 focus:border-[#E1E0CC]/60 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/50"
                      >
                        Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded-xl border border-[#E1E0CC]/15 bg-[#0D0D0B] px-4 py-3 text-sm text-[#E1E0CC] placeholder:text-[#E1E0CC]/30 focus:border-[#E1E0CC]/60 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/50"
                    >
                      Project or Inquiry
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell me about what you're building or looking for..."
                      className="w-full resize-none rounded-xl border border-[#E1E0CC]/15 bg-[#0D0D0B] px-4 py-3 text-sm text-[#E1E0CC] placeholder:text-[#E1E0CC]/30 focus:border-[#E1E0CC]/60 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[#E1E0CC] py-1 pl-5 pr-1 text-sm font-medium text-black transition-all duration-300 hover:gap-3.5"
                  >
                    Send inquiry
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black transition-transform duration-300 group-hover:scale-105">
                      <ArrowRight className="h-4 w-4 text-[#E1E0CC]" />
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Bottom Copyright & Back to Top */}
          <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-[#E1E0CC]/12 pt-6 font-mono text-[11px] text-[#E1E0CC]/45 sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} {PROFILE.fullName}</span>
            <span>Built with React, Framer Motion & Tailwind CSS</span>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 text-[#E1E0CC]/75 transition-colors hover:text-[#E1E0CC]"
            >
              Back to top
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
