"use client";

import { useReducedMotion } from "@/lib/motion";
import { gsap } from "gsap";
import { useEffect, useState } from "react";

type ScrambleOptions = {
  duration?: number | undefined;
  from?: string | undefined;
  onDigitLock?: (() => void) | undefined;
};

export function useScramble(
  target: string,
  { duration = 400, from, onDigitLock }: ScrambleOptions = {}
): string {
  const reducedMotion = useReducedMotion();
  const immediate = reducedMotion || duration <= 0;
  const [request, setRequest] = useState({
    target,
    duration,
    from,
    immediate,
    start: target,
  });
  const [frame, setFrame] = useState({ request, value: target });
  const value = frame.request === request ? frame.value : request.start;

  if (
    request.target !== target ||
    request.from !== from ||
    request.duration !== duration ||
    request.immediate !== immediate
  ) {
    const skipBoot = request.from !== undefined && from === undefined;
    const start = immediate || skipBoot ? target : (from ?? value);
    setRequest({ target, duration, from, immediate, start });
  }

  useEffect(() => {
    if (request.immediate || request.start === request.target) return;

    let digitCount = 0;
    const digits = Array.from(request.target, (digit, index) => {
      if (!/\d/.test(digit)) return { digit };
      const roll = Array.from({ length: 4 }, () =>
        String(Math.floor(Math.random() * 10))
      );
      return {
        digit,
        roll,
        offset: digitCount++,
        start: request.start[index] ?? digit,
        locked: false,
      };
    });
    const delay = Math.min(
      35,
      request.duration / (2 * Math.max(1, digitCount - 1))
    );
    const rollDuration = request.duration - delay * Math.max(0, digitCount - 1);
    const clock = { elapsed: 0 };
    let last = request.start;

    const tween = gsap.to(clock, {
      elapsed: request.duration,
      duration: request.duration / 1000,
      ease: "none",
      onUpdate: () => {
        const next = digits
          .map((cell) => {
            const { digit, roll, offset, start } = cell;
            if (!roll || offset === undefined) return digit;
            const age = clock.elapsed - offset * delay;
            if (age <= 0) return start;
            if (age >= rollDuration && !cell.locked) {
              cell.locked = true;
              onDigitLock?.();
            }
            return (
              roll[Math.floor((age / rollDuration) * roll.length)] ?? digit
            );
          })
          .join("");
        if (next !== last) {
          last = next;
          setFrame({ request, value: next });
        }
      },
      onComplete: () => setFrame({ request, value: request.target }),
    });
    return () => {
      tween.kill();
    };
  }, [request, onDigitLock]);

  return immediate ? target : value;
}
