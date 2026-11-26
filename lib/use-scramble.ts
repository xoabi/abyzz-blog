"use client";

import { useReducedMotion } from "@/lib/motion";
import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";

export function useScramble(target: string, { duration = 360 } = {}): string {
  const reducedMotion = useReducedMotion();
  const previous = useRef(target);
  const [frame, setFrame] = useState({ target, value: target });

  useEffect(() => {
    const start = previous.current;
    if (reducedMotion || duration <= 0 || start === target) {
      previous.current = target;
      return;
    }

    const digits = [...target];
    const offsets = digits.map(
      (_, index) =>
        digits.slice(0, index).filter((digit) => /\d/.test(digit)).length
    );
    const stagger = Math.min(
      35,
      duration / (Math.max(1, offsets.at(-1) ?? 0) * 2)
    );
    const rolls = digits.map((digit) =>
      /\d/.test(digit)
        ? Array.from({ length: 4 }, () =>
            String(Math.floor(Math.random() * 10))
          )
        : []
    );
    const clock = { elapsed: 0 };
    let last = start;
    const tween = gsap.to(clock, {
      elapsed: duration,
      duration: duration / 1000,
      ease: "none",
      onUpdate: () => {
        const value = digits
          .map((digit, index) => {
            if (!rolls[index]?.length) return digit;
            const delay = (offsets[index] ?? 0) * stagger;
            const progress = (clock.elapsed - delay) / (duration / 2);
            if (progress < 0) return start[index] ?? digit;
            const roll = rolls[index];
            return roll?.[Math.floor(progress * (roll?.length ?? 0))] ?? digit;
          })
          .join("");
        if (value !== last) {
          last = value;
          previous.current = value;
          setFrame({ target, value });
        }
      },
      onComplete: () => {
        previous.current = target;
        setFrame({ target, value: target });
      },
    });

    return () => {
      tween.kill();
    };
  }, [duration, reducedMotion, target]);

  return reducedMotion || duration <= 0 || frame.target !== target
    ? target
    : frame.value;
}
