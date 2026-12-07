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

    let digitCount = 0;
    const digits = Array.from(request.target, (digit, index) => {
      if (!/\d/.test(digit)) return { digit };
      const start = request.start[index] ?? digit;
      const candidates = "0123456789".replace(digit, "");
      let previous = start;
      const roll = Array.from({ length: 4 }, () => {
        const choices = candidates.replace(previous, "");
        previous = choices.charAt(Math.floor(Math.random() * choices.length));
        return previous;
      });
      return {
        digit,
        roll,
        offset: digitCount++,
        start,
        locked: false,
      };
    });
    const delay = Math.min(
      35,
      request.duration / (2 * Math.max(1, digitCount - 1))
    );
    const rollDuration = request.duration - delay * Math.max(0, digitCount - 1);
    let started: number | undefined;
    let last = request.start;

    function advance(time: number) {
      started ??= time;
      const elapsed = Math.min(request.duration, time - started);
      const destination = liveTarget?.() ?? request.target;
      const next = digits
        .map((cell, index) => {
          const { digit, roll, offset, start } = cell;
          if (!roll || offset === undefined) return digit;
          const age = elapsed - offset * delay;
          if (age < 0) return start;
          if (age >= rollDuration && !cell.locked) {
            cell.locked = true;
            onDigitLock?.();
          }
          return (
            roll[Math.floor((age / rollDuration) * roll.length)] ??
            destination.charAt(index)
          );
        })
        .join("");
      if (next !== last) {
        last = next;
        setFrame({ request, value: next });
      }
      if (elapsed < request.duration) stop = scheduleFrame(advance);
      else onSettled?.();
    }

    let stop = scheduleFrame(advance);
    return () => stop();
  }, [request, onDigitLock, liveTarget, onSettled]);

  return instantValue ?? value;
}
