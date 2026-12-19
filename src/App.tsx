import { MotionConfig } from "framer-motion";
import { ContactSection } from "@/components/ContactSection";
import { CustomCursor } from "@/components/CustomCursor";
import { FeaturedProjects } from "@/components/FeaturedProjects";
import { FloatingNav } from "@/components/FloatingNav";
import { InteractiveLab } from "@/components/InteractiveLab";
import { JourneySection } from "@/components/JourneySection";
import { ProjectArchive } from "@/components/ProjectArchive";
import { StorySection } from "@/components/StorySection";
import { PrismaHero } from "@/components/ui/prisma-hero";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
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
    </MotionConfig>
  );
}
