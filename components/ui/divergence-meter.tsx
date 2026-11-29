"use client";

import { useScramble } from "@/lib/use-scramble";
import { sfx } from "@/lib/sfx";
import type { ReactNode } from "react";
import { NixieArtwork } from "./nixie-artwork";

type DivergenceMeterProps = {
  value: string;
  from?: string | undefined;
  duration?: number | undefined;
  size?: "small" | "large";
  sound?: boolean;
} & (
  | { interactive?: false }
  | { interactive: true; onClick: () => void }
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

  if (props.interactive) {
    return (
      <button
        type="button"
        data-scrambling={digits !== value}
        data-reading={digits}
        className={className + " cursor-target"}
        onClick={props.onClick}
        aria-label={label + ". Change worldline"}
        title="Change worldline"
      >
        <span role="img" aria-label={label}>
          <NixieArtwork digits={digits} />
        </span>
      </button>
    );
  }
  return (
    <span
      className={className}
      role="img"
      aria-label={label}
      data-scrambling={digits !== value}
      data-reading={digits}
    >
      <NixieArtwork digits={digits} />
    </span>
  );
}
