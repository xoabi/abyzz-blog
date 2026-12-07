"use client";

import { useReducedMotion } from "@/lib/reduced-motion";
import { usePathname } from "next/navigation";
import {
  ViewTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import type {} from "react/canary";

const skippedTransition = "Transition was aborted because of invalid state";

function installHiddenTabTransitionFix() {
  const start = document.startViewTransition;
  if (typeof start !== "function") return;

  const withHiddenTabFix: typeof start = (options) => {
    const transition = start.call(document, options);
    if (
      document.documentElement.dataset.readingMotion === "reduce" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      transition.skipTransition();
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

export function WorldlineContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previous = useRef(pathname);
  const scrolled = useRef(false);
  const reduced = useReducedMotion();

  useLayoutEffect(installHiddenTabTransitionFix, []);

  useEffect(() => {
    const readScroll = () => {
      scrolled.current = window.scrollY > 0;
    };
    readScroll();
    window.addEventListener("scroll", readScroll, { passive: true });
    return () => window.removeEventListener("scroll", readScroll);
  }, []);

  useLayoutEffect(() => {
    if (previous.current === pathname) return undefined;
    previous.current = pathname;
    if (!window.location.hash && scrolled.current) {
      const frame = requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        scrolled.current = false;
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [pathname]);

  return (
    <ViewTransition
      key={pathname}
      default="none"
      enter={reduced ? "none" : "worldline-enter"}
      exit="none"
    >
      <div id="folio-scroll-content" className="folio-content">
        {children}
      </div>
    </ViewTransition>
  );
}
