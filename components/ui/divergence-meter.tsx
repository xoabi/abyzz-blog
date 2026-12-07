"use client";

import { sfx } from "@/lib/sfx";
import { useScramble } from "@/lib/use-scramble";
import localFont from "next/font/local";
import "./divergence-meter.css";
import type { CSSProperties } from "react";

const medium = localFont({
  src: "../../app/fonts/bonx/bonx-medium.woff2",
  variable: "--bonx-medium",
  adjustFontFallback: false,
  preload: false,
});
const silhouette = localFont({
  src: "../../app/fonts/bonx/bonx-silhouette.woff2",
  variable: "--bonx-silhouette",
  adjustFontFallback: false,
  preload: false,
});
const frame = localFont({
  src: "../../app/fonts/bonx/bonx-frame.woff2",
  variable: "--bonx-frame",
  adjustFontFallback: false,
  preload: false,
});

function playDigitLock() {
  sfx.play("nixie");
}

export function DivergenceMeter({
  value,
  from,
  live = false,
  sequence,
  liveTarget,
  onSettled,
  sound = false,
  size = "small",
  mode = "Worldline",
}: {
  value: string;
  from?: string | undefined;
  live?: boolean;
  sequence?: number | undefined;
  liveTarget?: (() => string) | undefined;
  onSettled?: (() => void) | undefined;
  sound?: boolean;
  size?: "small" | "large";
  mode?: string;
}) {
  const digits = useScramble(value, {
    from,
    sequence,
    liveTarget,
    onSettled,
    duration: live ? 0 : 400,
    onDigitLock: sound ? playDigitLock : undefined,
  });
  const fonts = [medium.variable, silhouette.variable, frame.variable].join(
    " "
  );
  return (
    <span
      className={`divergence-meter divergence-meter--${size} scoop ${fonts}`}
      style={{ "--tube-cells": digits.length } as CSSProperties}
      role="img"
      aria-label={`${mode} ${value}`}
      data-reading={digits}
      data-target={value}
      data-live={live}
      data-scrambling={digits !== value}
    >
      {Array.from(digits, (character, index) => (
        <span
          className="tube"
          aria-hidden="true"
          key={index}
          style={{ "--boot-order": index } as CSSProperties}
        >
          <span className="tube-mesh">0</span>
          <span className="tube-ghost">0</span>
          {character === "." ? (
            <span className="tube-decimal" />
          ) : (
            <span className="tube-filament" key={character}>
              <span className="tube-bloom">{character}</span>
              <span className="tube-core">{character}</span>
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
