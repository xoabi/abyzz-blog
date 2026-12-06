"use client";

import { useReducedMotion } from "@/lib/reduced-motion";
import { usePathname } from "next/navigation";
import { ViewTransition, useLayoutEffect, useRef, type ReactNode } from "react";
import type {} from "react/canary";

function syncScrollState() {
  document.documentElement.toggleAttribute(
    "data-page-scrolled",
    window.scrollY > 0
  );
}

export function WorldlineContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previous = useRef(pathname);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    syncScrollState();
    window.addEventListener("scroll", syncScrollState, { passive: true });
    window.addEventListener("resize", syncScrollState);
    return () => {
      window.removeEventListener("scroll", syncScrollState);
      window.removeEventListener("resize", syncScrollState);
    };
  }, []);

  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (!window.location.hash)
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    syncScrollState();
  }, [pathname]);

  return (
    <ViewTransition
      key={pathname}
      default="none"
      enter={reduced ? "none" : "worldline-enter"}
      exit={reduced ? "none" : "worldline-exit"}
    >
      <div id="folio-scroll-content" className="folio-content">
        {children}
      </div>
    </ViewTransition>
  );
}
