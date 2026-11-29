"use client";

import { withSakuga } from "@/lib/sakuga-lazy";
import type { SakugaButtonElement } from "@/types/sakuga";
import { useRef, type MouseEvent, type ReactNode } from "react";

export function SakugaPress({
  children,
  quiet = false,
  onApproach,
  onAction,
}: {
  children: ReactNode;
  quiet?: boolean;
  onApproach?: () => void;
  onAction?: () => void;
}) {
  const effect = useRef<SakugaButtonElement>(null);

  function prefetchEffect() {
    withSakuga(({ prepareSakuga }) => prepareSakuga("button"));
    onApproach?.();
  }

  function activate(event: MouseEvent<HTMLSpanElement>) {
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

    const anchor = event.target.closest<HTMLElement>(
      "a[href], button:not(:disabled)"
    );
    if (!anchor || !event.currentTarget.contains(anchor)) return;
    onAction?.();
    if (!event.isTrusted) return;
    withSakuga(({ playSakuga }) =>
      playSakuga("button", () => {
        if (anchor.isConnected) effect.current?.impact?.(anchor);
      })
    );
  }

  return (
    <span
      className="inline-flex max-w-full"
      onPointerEnter={prefetchEffect}
      onPointerDown={prefetchEffect}
      onFocus={prefetchEffect}
      onClickCapture={activate}
    >
      {children}
      <sakuga-button
        ref={effect}
        effect-only=""
        {...(quiet ? { variant: "secondary" } : {})}
        hidden
        aria-hidden="true"
      />
    </span>
  );
}
