"use client";

import { useReducedMotion } from "@/lib/reduced-motion";
import { usePathname } from "next/navigation";
import { ViewTransition, useLayoutEffect, useRef, type ReactNode } from "react";
import type {} from "react/canary";

const skippedTransition = "Transition was aborted because of invalid state";

function installHiddenTabTransitionFix() {
  const start = document.startViewTransition;
  if (typeof start !== "function") return;

  const withHiddenTabFix: typeof start = (options) => {
    const transition = start.call(document, options);
    const ready = transition.ready.catch((error: unknown) => {
      // Bundled React handles the original Chromium message as an expected
      // skip, but reports the newer message with the hidden-document suffix.
      if (
        error instanceof DOMException &&
        error.name === "InvalidStateError" &&
        error.message === skippedTransition + ". Document hidden"
      ) {
        throw new DOMException(skippedTransition, error.name);
      }
      throw error;
    });
    return Object.defineProperty(transition, "ready", {
      configurable: true,
      value: ready,
    });
  };

  document.startViewTransition = withHiddenTabFix;
  return () => {
    if (document.startViewTransition === withHiddenTabFix)
      document.startViewTransition = start;
  };
}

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

  useLayoutEffect(installHiddenTabTransitionFix, []);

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
