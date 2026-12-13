"use client";

import { useState } from "react";
import "./disk-reader.css";

const samples = [
  ["PNG image", "89 50 4E 47 0D 0A 1A 0A"],
  ["ZIP archive", "50 4B 03 04 14 00 00 00"],
  ["PDF document", "25 50 44 46 2D 31 2E 37"],
  ["ELF binary", "7F 45 4C 46 02 01 01 00"],
  ["GIF image", "47 49 46 38 39 61 01 00"],
  ["SQLite database", "53 51 4C 69 74 65 20 66"],
  ["FLAC audio", "66 4C 61 43 00 00 00 22"],
  ["abyzz.dev", "61 62 79 7A 7A 2E 64 65 76"],
] as const;

const step = 360 / samples.length;

export function DiskReader() {
  const [turn, setTurn] = useState(0);
  const sector = ((turn % samples.length) + samples.length) % samples.length;
  const [name, bytes] = samples[sector]!;
  const move = (offset: number) => setTurn((n) => n + offset);

  return (
    <section className="disk-reader" aria-label="Interactive file signatures">
      <h2 className="caps">Signature reader</h2>
      <button
        type="button"
        className="platter"
        aria-label="Read next sample sector"
        onClick={() => move(1)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
      >
        <svg
          viewBox="-180 -180 360 360"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path d="M-164 -142v-22h22m284 0h22v22m0 284v22h-22m-284 0h-22v-22" />
          <circle r="156" strokeDasharray="1 5.126" strokeWidth="7" />
          <circle r="145" fill="var(--bg)" />
          <path
            d="M-54 -129A140 140 0 0 1 54 -129L21 -50A54 54 0 0 0 -21 -50Z"
            fill="var(--nixie)"
            fillOpacity=".13"
            stroke="none"
          />
          <g
            className="disk-rotor"
            style={{ transform: `rotate(${-turn * step}deg)` }}
          >
            {samples.map(([, signature], i) => (
              <g
                key={signature}
                transform={`rotate(${step * i})`}
                stroke={i === sector ? "var(--nixie)" : undefined}
              >
                <path d="M-53 -129 -21 -50" />
                <text
                  y="-119"
                  textAnchor="middle"
                  fill={i === sector ? "var(--nixie)" : "var(--ink-dim)"}
                  stroke="none"
                >
                  0{i}
                </text>
                {signature.split(" ").map((hex, j) => (
                  <circle
                    key={j}
                    r={108 - j * 6}
                    strokeWidth="3.5"
                    pathLength="360"
                    transform="rotate(-109)"
                    strokeDasharray={`${6 + parseInt(hex, 16) / 8} 360`}
                  />
                ))}
              </g>
            ))}
            <circle r="43" strokeWidth="2" />
            <circle r="34" strokeWidth="4" strokeDasharray="2 6.217" />
            <circle r="20" fill="var(--bg-raised)" />
            <path d="M-9 0H9M0 -9V9" stroke="var(--nixie)" />
          </g>
          <path d="M-6 -170h12l-6 11Z" fill="var(--nixie)" stroke="none" />
          <g
            key={turn}
            className="disk-arm"
            stroke="var(--ink-dim)"
            strokeWidth="2"
          >
            <path
              d="M150 130 70 -57 8 -93 -7 -89 57 -44 125 141Z"
              fill="var(--bg-raised)"
            />
            <path d="M134 118 64 -50 31 -71" />
            <circle cx="139" cy="135" r="21" fill="var(--bg-raised)" />
            <circle cx="139" cy="135" r="10" stroke="var(--nixie)" />
            <path d="M-4 -93 9 -90" strokeWidth="6" stroke="var(--nixie)" />
          </g>
        </svg>
      </button>
      <div className="disk-controls">
        <button
          type="button"
          className="editorial-key scoop"
          aria-label="Previous sector"
          onClick={() => move(-1)}
        >
          ←
        </button>
        <output aria-live="polite" aria-atomic="true">
          <span>Sector 0{sector}</span> {name}
          <code>{bytes}</code>
        </output>
        <button
          type="button"
          className="editorial-key scoop"
          aria-label="Next sector"
          onClick={() => move(1)}
        >
          →
        </button>
      </div>
      <p>Tap the disk to inspect a sample file header.</p>
    </section>
  );
}
