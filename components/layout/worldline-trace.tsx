"use client";

import { useReducedMotion } from "@/lib/reduced-motion";
import { afterPaint } from "@/lib/after-paint";
import { useEffect, useRef } from "react";
import { useReadingSettings } from "./reading-preferences";

export function WorldlineTrace() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { cursor } = useReadingSettings();
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !cursor || reduced) return;
    const media = matchMedia("(hover: hover) and (pointer: fine)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    let last: PointerEvent | undefined;
    let loading = false;
    let disposed = false;
    let disconnect: VoidFunction | undefined;
    let cancelStart: VoidFunction | undefined;

    function start(event: PointerEvent) {
      if (
        event.pointerType === "touch" ||
        !media.matches ||
        document.hidden ||
        connection?.saveData
      )
        return;
      last = event;
      if (loading) return;
      loading = true;
      cancelStart = afterPaint(() => {
        void import("./worldline-trace-runtime")
          .then(({ connectTrace }) => {
            if (disposed) return;
            window.removeEventListener("pointermove", start);
            window.removeEventListener("pointerdown", reset);
            disconnect = connectTrace(canvas!, last);
          })
          .catch(() => {
            loading = false;
          });
      });
    }
    function reset() {
      last = undefined;
    }
    window.addEventListener("pointermove", start, { passive: true });
    window.addEventListener("pointerdown", reset, { passive: true });
    return () => {
      disposed = true;
      cancelStart?.();
      window.removeEventListener("pointermove", start);
      window.removeEventListener("pointerdown", reset);
      disconnect?.();
    };
  }, [cursor, reduced]);

  return (
    <canvas
      className="worldline-trace"
      aria-hidden="true"
      data-active="false"
      ref={ref}
    />
  );
}
