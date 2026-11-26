"use client";

import { createFrameQueue } from "@/lib/gsap-frame";
import { useEffect, useRef } from "react";

export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = bar.current;
    if (!track) return;
    let needsMeasure = true;
    let range = 0;
    let lastRatio = -1;

    const { schedule, cancel } = createFrameQueue(() => {
      if (needsMeasure) {
        range = document.documentElement.scrollHeight - window.innerHeight;
        needsMeasure = false;
      }
      const ratio =
        range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      if (ratio === lastRatio) return;
      lastRatio = ratio;
      track.style.setProperty("--scroll-progress", String(ratio));
    });
    const resize = () => {
      needsMeasure = true;
      schedule();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    schedule();
    return () => {
      observer.disconnect();
      cancel();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <div ref={bar} aria-hidden="true" className="scroll-progress" />;
}
