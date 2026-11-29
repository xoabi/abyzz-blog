"use client";

import { memo, useEffect, useId, useState } from "react";
import { nixieGlyphs } from "./nixie-glyphs";

const TUBE_WIDTH = 40;
const TUBE_HEIGHT = 128;
const TUBE_PITCH = 43;
const glyphEntries = Object.entries(nixieGlyphs);
const fontLayers = ["Medium", "Silhouette", "Frame"];
let fontLoad: Promise<boolean> | undefined;

function loadBonx() {
  return (fontLoad ??= Promise.all(
    fontLayers.map((layer) =>
      document.fonts.load(`16px "BONX Meter ${layer}"`, "0")
    )
  )
    .then((layers) =>
      layers.every((faces) => faces.some((face) => face.status === "loaded"))
    )
    .catch(() => false));
}

const MeterDefinitions = memo(function MeterDefinitions({ id }: { id: string }) {
  return (
    <defs>
      {glyphEntries.map(([digit, path]) => (
        <symbol key={digit} id={`${id}-wire-${digit}`} viewBox="0 0 40 80">
          <path className="meter-drawn-layer" d={path} fill="none" />
          <text
            className="meter-bonx-layer meter-font-digit"
            x="20"
            y="71"
            fontSize="82"
            textAnchor="middle"
          >
            {digit}
          </text>
        </symbol>
      ))}
      <symbol id={`${id}-wire-.`} viewBox="0 0 40 80">
        <circle cx="8" cy="73" r="1.45" fill="currentColor" />
      </symbol>
      <g id={`${id}-stack`}>
        <g className="meter-drawn-layer">
          {glyphEntries.map(([digit]) => (
            <use
              key={digit}
              className="meter-ghost"
              href={`#${id}-wire-${digit}`}
              y="25"
              width="40"
              height="80"
            />
          ))}
        </g>
        <text
          className="meter-bonx-layer meter-font-stack"
          x="20"
          y="96"
          fontSize="82"
          textAnchor="middle"
        >
          0
        </text>
      </g>
      <linearGradient id={`${id}-glass`}>
        <stop stopColor="var(--meter-base)" />
        <stop offset=".14" stopColor="var(--meter-window)" />
        <stop offset=".86" stopColor="var(--meter-window)" />
        <stop offset="1" stopColor="var(--meter-base)" />
      </linearGradient>
      <radialGradient id={`${id}-haze`} cy=".55" r=".68">
        <stop stopColor="var(--meter-haze)" stopOpacity=".9" />
        <stop offset=".64" stopColor="var(--meter-haze)" stopOpacity=".45" />
        <stop offset="1" stopColor="var(--meter-haze)" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-metal`} x2="0" y2="1">
        <stop stopColor="var(--meter-metal)" />
        <stop offset=".19" stopColor="var(--meter-base)" />
        <stop offset=".78" stopColor="var(--meter-base)" />
        <stop offset="1" stopColor="var(--meter-metal)" />
      </linearGradient>
      <pattern
        id={`${id}-mesh`}
        width="3.2"
        height="3.2"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M.4 .4H3.6M.4 .4V3.6"
          fill="none"
          stroke="var(--meter-mesh)"
          strokeWidth=".8"
        />
      </pattern>
      <g id={`${id}-screen`} className="meter-mesh">
        <rect
          className="meter-drawn-layer"
          x="3"
          y="23"
          width="34"
          height="79"
          fill={`url(#${id}-mesh)`}
        />
        <text
          className="meter-bonx-layer meter-font-mesh"
          x="3"
          y="87"
          fontSize="80"
          textLength="34"
          lengthAdjust="spacingAndGlyphs"
        >
          0
        </text>
      </g>
      <filter
        id={`${id}-bloom`}
        filterUnits="userSpaceOnUse"
        x="-13"
        y="-12"
        width="66"
        height="152"
        colorInterpolationFilters="sRGB"
      >
        <feGaussianBlur stdDeviation="2.8" />
      </filter>
      <g id={`${id}-housing`}>
        <path
          className="meter-housing"
          d="M5 1H35Q39 1 39 7V118Q39 123 35 124H5Q1 123 1 118V7Q1 1 5 1Z"
        />
        <path
          className="meter-edge"
          d="M36 3Q38 4 38 8V110M3 110V8Q3 4 5 3"
          vectorEffect="non-scaling-stroke"
        />
        <rect x="3" y="19" width="34" height="84" rx="1" fill={`url(#${id}-glass)`} />
        <rect x="3" y="19" width="34" height="84" rx="1" fill={`url(#${id}-haze)`} />
        <path className="meter-seal" d="M4 18H36M5 103H35M5 108H35" />
        <ellipse className="meter-ring" cx="20" cy="20" rx="13" ry="2.1" />
        <path className="meter-reflection" d="M5 15Q11 16 16 15M7 23V101M34 23V101" />
        <circle className="meter-cap-glint" cx="11" cy="7" r=".85" />
        <path className="meter-base" d="M3 104H37V119L39 123V127H1V123L3 119Z" />
        <path className="meter-pin" d="M9 111L11 120M16 111L17 121M24 111L23 121M31 111L29 120" />
        <path className="meter-pin-ticks" d="M11 114V118M20 114V118M29 114V118" />
        <path
          d="M1.5 121Q20 126 38.5 121V125Q20 130 1.5 125Z"
          fill={`url(#${id}-metal)`}
        />
      </g>
    </defs>
  );
});

function Cathode({
  id,
  digit,
  outgoing = false,
}: {
  id: string;
  digit: string;
  outgoing?: boolean;
}) {
  const wire = {
    href: `#${id}-wire-${digit}`,
    y: 25,
    width: 40,
    height: 80,
  };
  return (
    <>
      <use {...wire} className="meter-bloom" filter={`url(#${id}-bloom)`} />
      <use {...wire} className={outgoing ? "meter-digit-outgoing" : "meter-digit"} />
      <use {...wire} className="meter-core" />
    </>
  );
}

const Tube = memo(function Tube({
  id,
  digit,
  index,
}: {
  id: string;
  digit: string;
  index: number;
}) {
  const [reading, setReading] = useState({
    current: digit,
    previous: "",
  });
  if (reading.current !== digit) {
    setReading({ current: digit, previous: reading.current });
  }
  const { previous } = reading;

  return (
    <g className="meter-cell" transform={`translate(${index * TUBE_PITCH} 0)`}>
      <use href={`#${id}-housing`} />
      <use href={`#${id}-stack`} />
      {previous && (
        <g key={`old-${digit}`} className="meter-outgoing">
          <Cathode id={id} digit={previous} outgoing />
        </g>
      )}
      <g key={digit} className={previous ? "meter-striking" : "meter-lit"}>
        <Cathode id={id} digit={digit} />
      </g>
      <use href={`#${id}-screen`} />
    </g>
  );
});

export function NixieArtwork({ digits }: { digits: string }) {
  const id = useId();
  const [bonxReady, setBonxReady] = useState(false);
  const width = Math.max(TUBE_WIDTH, (digits.length - 1) * TUBE_PITCH + TUBE_WIDTH);

  useEffect(() => {
    if (!document.fonts) return;
    let active = true;
    void loadBonx().then((ready) => {
      if (active && ready) setBonxReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="meter-art"
      data-bonx-ready={bonxReady}
      width={width}
      height={TUBE_HEIGHT}
      viewBox={`0 0 ${width} ${TUBE_HEIGHT}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <MeterDefinitions id={id} />
      {Array.from(digits, (digit, index) => (
        <Tube key={index} id={id} digit={digit} index={index} />
      ))}
    </svg>
  );
}
