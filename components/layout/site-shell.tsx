"use client";

import { Footer } from "@/components/layout/footer";
import { Nav } from "@/components/layout/nav";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { WorldlineSpine } from "@/components/layout/worldline-spine";
import {
  BOOT_DURATION,
  WorldlineContent,
  useWorldlineMotion,
} from "@/components/layout/worldline-motion";
import type { ReactNode } from "react";

export function SiteShell({ children }: { children: ReactNode }) {
  const { booting, value, animate, cycleWorldline } = useWorldlineMotion();

  return (
    <>
      <Nav
        value={value}
        animateMeter={animate}
        onMeterClick={cycleWorldline}
        bootDuration={booting ? BOOT_DURATION : 0}
      />
      <WorldlineSpine />
      <ScrollProgress />
      <WorldlineContent booting={booting}>{children}</WorldlineContent>
      <Footer />
    </>
  );
}
