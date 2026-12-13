"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/reduced-motion";
import { useReadingSettings } from "./reading-preferences";

export function ClickMarker() {
  const ref = useRef<SVGSVGElement>(null);
  const { cursor } = useReadingSettings();
  const reduced = useReducedMotion();

  useEffect(() => {
    const marker = ref.current;
    if (!marker || !cursor || reduced) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean };
      }
    ).connection;
    let pulse: Animation | undefined;

    function mark(event: PointerEvent) {
      if (
        event.pointerType !== "mouse" ||
        event.button !== 0 ||
        !fine.matches ||
        connection?.saveData ||
        !(event.target instanceof Element) ||
        event.target.closest(
          "pre, code, input, textarea, select, [contenteditable], dialog, [data-no-trace]"
        )
      )
        return;

      pulse?.cancel();
      const position = `translate(${event.clientX}px, ${event.clientY}px)`;
      pulse = marker!.animate(
        [
          { transform: position + " scale(1.3)", opacity: 0.5 },
          { transform: position, opacity: 1, offset: 0.38 },
          { transform: position, opacity: 0 },
        ],
        { duration: 300, easing: "ease-out" }
      );
    }

    window.addEventListener("pointerdown", mark, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", mark);
      pulse?.cancel();
    };
  }, [cursor, reduced]);

  return (
    <svg
      ref={ref}
      className="click-marker"
      aria-hidden="true"
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M1 7V1H7M19 1H25V7M25 19V25H19M7 25H1V19" />
    </svg>
  );
}
