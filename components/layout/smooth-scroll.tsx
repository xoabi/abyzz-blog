"use client";

import { gsap } from "gsap";
import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";
import { features } from "@/lib/config";
import { useReducedMotion } from "@/lib/motion";

const scrollKeys = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
  "Tab",
]);

export function SmoothScroll({ children }: { children: ReactNode }): ReactNode {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (
      !features.smoothScroll ||
      reducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const lenis = new Lenis({
      autoRaf: false,
      anchors: false,
      stopInertiaOnNavigate: true,
      duration: 0.44,
      easing: (progress) => 1 - (1 - progress) ** 4,
      prevent: (element) =>
        element.matches(".worldline-spine, pre, [role='region']"),
    });

    let running = false;
    let mounted = true;
    let time = 1;
    let lastTick: number | undefined;

    function stopTicker() {
      gsap.ticker.remove(tick);
      running = false;
      lastTick = undefined;
    }

    function tick(seconds: number) {
      // Keep the clock continuous through idle periods without advancing by idle time.
      time += lastTick === undefined ? 0 : (seconds - lastTick) * 1000;
      lastTick = seconds;
      lenis.raf(time);
      if (!lenis.isSmooth) stopTicker();
    }

    const unsubscribe = lenis.on("virtual-scroll", ({ event }) => {
      if (event.type !== "wheel" || running) return;
      // Lenis emits before it decides whether to smooth this wheel event.
      queueMicrotask(() => {
        if (!mounted || running || !lenis.isSmooth) return;
        running = true;
        gsap.ticker.add(tick);
      });
    });

    function cancelInertia() {
      if (!lenis.isSmooth) return;
      lenis.stop();
      lenis.start();
      stopTicker();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (!event.defaultPrevented && scrollKeys.has(event.key)) cancelInertia();
    }

    function onLinkClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return;

      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        link &&
        !link.hasAttribute("download") &&
        (!link.target || link.target === "_self")
      ) {
        cancelInertia();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onLinkClick);
    window.addEventListener("popstate", cancelInertia);
    window.addEventListener("hashchange", cancelInertia);

    return () => {
      mounted = false;
      unsubscribe();
      stopTicker();
      lenis.destroy();
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onLinkClick);
      window.removeEventListener("popstate", cancelInertia);
      window.removeEventListener("hashchange", cancelInertia);
    };
  }, [reducedMotion]);

  return <>{children}</>;
}
