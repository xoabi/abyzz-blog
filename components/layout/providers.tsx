"use client";

import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { SoundInteractions } from "@/components/layout/sound-effects";
import { ThemeProvider } from "@/components/layout/theme-provider";
import TargetCursor from "@/components/ui/target-cursor";
import { ReducedMotionProvider } from "@/lib/motion";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }): ReactNode {
  return (
    <ThemeProvider>
      <ReducedMotionProvider>
        <SmoothScroll>
          <TargetCursor />
          <SoundInteractions />
          {children}
        </SmoothScroll>
      </ReducedMotionProvider>
    </ThemeProvider>
  );
}
