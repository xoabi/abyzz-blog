"use client";

import { scheduleFrame } from "@/lib/gsap-frame";
import { useReducedMotion } from "@/lib/reduced-motion";
import { usePathname } from "next/navigation";
import { ViewTransition, useEffect, useState, type ReactNode } from "react";
import type {} from "react/canary";

const BOOT_KEY = "abyzz:booted";
const DEFAULT_WORLDLINE = "1.048596";
const STARTING_WORLDLINE = "0.571024";
export const BOOT_DURATION = 600;

type Worldline = typeof DEFAULT_WORLDLINE | typeof STARTING_WORLDLINE;

function alternateWorldline(value: Worldline): Worldline {
  return value === DEFAULT_WORLDLINE ? STARTING_WORLDLINE : DEFAULT_WORLDLINE;
}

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
    const cancelStart = scheduleFrame(start);

    function cleanup() {
      window.removeEventListener("keydown", finish, true);
      window.removeEventListener("pointerdown", finish, true);
      window.removeEventListener("click", finish, true);
      window.removeEventListener("popstate", finish);
      motionPreference.removeEventListener("change", finish);
      cancelStart();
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
  const [meter, setMeter] = useState<{
    pathname: string;
    value: Worldline;
    animate: boolean;
  }>({
    pathname,
    value: DEFAULT_WORLDLINE,
    animate: true,
  });

  if (pathname !== meter.pathname) {
    setMeter({
      pathname,
      value: alternateWorldline(meter.value),
      animate: true,
    });
  }

  function cycleWorldline() {
    setMeter((current) => ({
      ...current,
      value: alternateWorldline(current.value),
      animate: false,
    }));
  }

  return { booting, value: meter.value, animate: meter.animate, cycleWorldline };
}
