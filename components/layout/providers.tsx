"use client";

import { SoundInteractions } from "@/components/layout/sound-effects";
import { ThemeProvider } from "@/components/layout/theme-provider";
import type { PointerPosition } from "@/components/ui/target-cursor";
import { ReducedMotionProvider, useReducedMotion } from "@/lib/reduced-motion";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

const pointerQuery = "(hover: hover) and (pointer: fine)";

function subscribeToPointer(listener: () => void) {
  const pointer = window.matchMedia(pointerQuery);
  pointer.addEventListener("change", listener);
  return () => pointer.removeEventListener("change", listener);
}

function hasFinePointer() {
  return window.matchMedia(pointerQuery).matches;
}

function DesktopEffects() {
  const reducedMotion = useReducedMotion();
  const finePointer = useSyncExternalStore(
    subscribeToPointer,
    hasFinePointer,
    () => false
  );
  const enabled = finePointer && !reducedMotion;
  const pointer = useRef<PointerPosition | undefined>(undefined);
  const [Motion, setMotion] = useState<
    typeof import("./desktop-motion").DesktopMotion | null
  >(null);

  useEffect(() => {
    if (!enabled || Motion) return;
    let cancelled = false;
    let loading = false;

    function load() {
      if (loading) return;
      loading = true;
      void import("./desktop-motion").then(
        ({ DesktopMotion }) => {
          if (!cancelled) setMotion(() => DesktopMotion);
        },
        // A missing effects chunk leaves the native pointer and scroll in place.
        () => {}
      );
    }

    function approach(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      pointer.current = { x: event.clientX, y: event.clientY };
      load();
    }

    function leave(event: PointerEvent) {
      if (!event.relatedTarget) pointer.current = undefined;
    }

    window.addEventListener("pointermove", approach, { passive: true });
    window.addEventListener("pointerout", leave, { passive: true });
    window.addEventListener("wheel", load, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener("pointermove", approach);
      window.removeEventListener("pointerout", leave);
      window.removeEventListener("wheel", load);
    };
  }, [enabled, Motion]);

  return enabled && Motion ? <Motion initialPointer={pointer} /> : null;
}

export function Providers({ children }: { children: ReactNode }): ReactNode {
  return (
    <ThemeProvider>
      <ReducedMotionProvider>
        <DesktopEffects />
        <SoundInteractions />
        {children}
      </ReducedMotionProvider>
    </ThemeProvider>
  );
}
