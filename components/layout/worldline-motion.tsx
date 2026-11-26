"use client";

import { useReducedMotion } from "@/lib/motion";
import { gsap } from "gsap";
import { usePathname } from "next/navigation";
import { ViewTransition, useEffect, useState, type ReactNode } from "react";
import type {} from "react/canary";

const BOOT_KEY = "abyzz:booted";
export const BOOT_DURATION = 600;

function useBootReveal(): boolean {
  const [booting, setBooting] = useState(false);
  useEffect(() => {
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    try {
      if (window.sessionStorage.getItem(BOOT_KEY)) return;
      if (motionPreference.matches) {
        window.sessionStorage.setItem(BOOT_KEY, "1");
        return;
      }
    } catch {
      return;
    }

    let timeout: number | undefined;
    let finished = false;

    function markBooted() {
      try {
        window.sessionStorage.setItem(BOOT_KEY, "1");
      } catch {
        // Storage can become unavailable during a session.
      }
    }

    function finish() {
      if (finished) return;
      finished = true;
      markBooted();
      cleanup();
      setBooting(false);
    }

    function start() {
      markBooted();
      setBooting(true);
      timeout = window.setTimeout(finish, BOOT_DURATION);
    }

    window.addEventListener("keydown", finish, { capture: true });
    window.addEventListener("pointerdown", finish, { capture: true });
    window.addEventListener("click", finish, { capture: true });
    window.addEventListener("popstate", finish);
    motionPreference.addEventListener("change", finish);
    gsap.ticker.add(start, true);

    function cleanup() {
      window.removeEventListener("keydown", finish, true);
      window.removeEventListener("pointerdown", finish, true);
      window.removeEventListener("click", finish, true);
      window.removeEventListener("popstate", finish);
      motionPreference.removeEventListener("change", finish);
      gsap.ticker.remove(start);
      window.clearTimeout(timeout);
    }
    return cleanup;
  }, []);

  return booting;
}

export function WorldlineContent({
  children,
  booting,
}: {
  children: ReactNode;
  booting: boolean;
}) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();

  return (
    <div id="page-content" data-booting={booting}>
      <ViewTransition
        key={pathname}
        default="none"
        enter={reducedMotion ? "none" : "worldline-enter"}
        exit={reducedMotion ? "none" : "worldline-exit"}
      >
        <div className="worldline-page" data-phase="enter">
          {children}
        </div>
      </ViewTransition>
    </div>
  );
}

export function useWorldlineMotion() {
  const pathname = usePathname();
  const booting = useBootReveal();
  const [navigation, setNavigation] = useState({ pathname, value: "1.048596" });

  if (pathname !== navigation.pathname) {
    setNavigation({
      pathname,
      value: navigation.value === "1.048596" ? "0.571024" : "1.048596",
    });
  }

  return { booting, value: navigation.value };
}
