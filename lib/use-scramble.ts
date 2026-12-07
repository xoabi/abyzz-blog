"use client";

import { useReducedMotion } from "@/lib/reduced-motion";
import {
  alignScrambleStart,
  instantScrambleValue,
} from "@/lib/scramble-display";
import { useEffect, useState } from "react";

type ScrambleOptions = {
  duration?: number | undefined;
  from?: string | undefined;
  sequence?: number | undefined;
  liveTarget?: (() => string) | undefined;
  onSettled?: (() => void) | undefined;
  onDigitLock?: (() => void) | undefined;
};

function scheduleFrame(callback: FrameRequestCallback): VoidFunction {
  const frame = requestAnimationFrame(callback);
  return () => cancelAnimationFrame(frame);
}

export function useScramble(
  target: string,
  {
    duration = 400,
    from,
    onDigitLock,
    sequence,
    liveTarget,
    onSettled,
  }: ScrambleOptions = {}
): string {
  const reducedMotion = useReducedMotion();
  const instantValue = instantScrambleValue(target, reducedMotion, duration);
  const immediate = instantValue !== undefined;
  const [request, setRequest] = useState({
    target,
    duration,
    from,
    sequence,
    immediate,
    start: target,
    animate: false,
  });
  const [frame, setFrame] = useState({ request, value: target });
  const value = frame.request === request ? frame.value : request.start;

  if (
    request.target !== target ||
    request.from !== from ||
    request.sequence !== sequence ||
    request.duration !== duration ||
    request.immediate !== immediate
  ) {
    const changedTarget = request.target !== target;
    const skipBoot =
      request.from !== undefined && from === undefined && !changedTarget;
    const start =
      immediate || skipBoot
        ? target
        : alignScrambleStart(target, from ?? value);
    const animate =
      !immediate &&
      (changedTarget || start !== target || request.sequence !== sequence);
    setRequest({ target, duration, from, sequence, immediate, start, animate });
  }

  useEffect(() => {
    if (!request.animate) {
      if (onSettled && request.immediate) return scheduleFrame(onSettled);
      return;
    }

    let stop: VoidFunction | undefined;
    let cancelled = false;
    void import("./scramble-animation")
      .then(({ animateScramble }) => {
        if (cancelled) return;
        stop = animateScramble(request, {
          liveTarget,
          onSettled,
          onDigitLock,
          onValue: (value) => setFrame({ request, value }),
        });
      })
      .catch(() => {
        if (cancelled) return;
        setFrame({ request, value: liveTarget?.() ?? request.target });
        onSettled?.();
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [request, onDigitLock, liveTarget, onSettled]);

  return instantValue ?? value;
}
