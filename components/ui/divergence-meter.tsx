"use client";

import { useScramble } from "@/lib/use-scramble";
import { sfx } from "@/lib/sfx";
import type { ReactNode } from "react";

type DivergenceMeterProps = {
  value: string;
  from?: string | undefined;
  duration?: number | undefined;
  size?: "small" | "large";
  sound?: boolean;
} & (
  | { interactive?: false }
  | { interactive: true; unknown?: boolean; onClick: () => void }
);

function playDigitLock() {
  sfx.play("nixie");
}

export function DivergenceMeter(props: DivergenceMeterProps): ReactNode {
  const { value, size = "small" } = props;
  const digits = useScramble(value, {
    from: props.from,
    duration: props.duration,
    onDigitLock: props.sound ? playDigitLock : undefined,
  });
  const label = "Worldline divergence " + value;
  const className = "divergence-meter divergence-meter--" + size;
  const cells = digits.split("").map((digit, index) => (
    <span
      key={index}
      className={digit === "." ? "meter-point" : "meter-cell"}
      aria-hidden="true"
    >
      {digit}
    </span>
  ));

  if (props.interactive) {
    return (
      <button
        type="button"
        data-scrambling={digits !== value}
        className={className + " cursor-target"}
        onClick={props.onClick}
        aria-label={
          label +
          (props.unknown ? ". Unknown worldline." : ".") +
          " Change worldline"
        }
      >
        {cells}
      </button>
    );
  }
  return (
    <span
      className={className}
      role="img"
      aria-label={label}
      data-scrambling={digits !== value}
    >
      {cells}
    </span>
  );
}
