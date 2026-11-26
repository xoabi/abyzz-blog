"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function ScrollProgress({
  mobileOnly = false,
}: {
  mobileOnly?: boolean;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const track = bar.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      track.style.setProperty("--scroll-progress", String(ratio));
      frame = 0;
    };
    const requestUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(requestUpdate);
    observer.observe(document.body);
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    requestUpdate();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, [pathname]);

  return (
    <div
      ref={bar}
      aria-hidden="true"
      className={
        mobileOnly
          ? "scroll-progress scroll-progress--mobile"
          : "scroll-progress scroll-progress--post"
      }
    />
  );
}
