import { MotionConfig, useReducedMotion } from "framer-motion";
import type { LenisOptions } from "lenis";
import { ReactLenis } from "lenis/react";
import { useMemo } from "react";
import { ContactSection } from "@/components/ContactSection";
import { CustomCursor } from "@/components/CustomCursor";
import { FeaturedProjects } from "@/components/FeaturedProjects";
import { FloatingNav } from "@/components/FloatingNav";
import { InteractiveLab } from "@/components/InteractiveLab";
import { JourneySection } from "@/components/JourneySection";
import { ProjectArchive } from "@/components/ProjectArchive";
import { StorySection } from "@/components/StorySection";
import { PrismaHero } from "@/components/ui/prisma-hero";

const anchorEasing = (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t));

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  const lenisOptions = useMemo<LenisOptions>(
    () =>
      prefersReducedMotion
        ? {
            autoRaf: true,
            lerp: 1,
            smoothWheel: false,
            anchors: false,
          }
        : {
            autoRaf: true,
            lerp: 0.095,
            wheelMultiplier: 1,
            touchMultiplier: 1.4,
            smoothWheel: true,
            anchors: {
              duration: 1.05,
              easing: anchorEasing,
            },
          },
    [prefersReducedMotion],
  );

  return (
    <MotionConfig reducedMotion="user">
      <ReactLenis root options={lenisOptions}>
        <div className="min-h-screen bg-black text-[#E1E0CC]">
          <CustomCursor />
          <FloatingNav />
          <main>
            <PrismaHero />
            <StorySection />
            <FeaturedProjects />
            <ProjectArchive />
            <InteractiveLab />
            <JourneySection />
          </main>
          <ContactSection />
        </div>
      </ReactLenis>
    </MotionConfig>
  );
}
