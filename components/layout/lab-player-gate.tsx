"use client";

import { useRef, useState } from "react";
import type { PlayerTrack } from "@/lib/music";
import { usePlayerPlacement } from "./lab-player-placement";
import { announceOverlay } from "./overlay-events";
import "./lab-player.css";

type Player = typeof import("./lab-player").LabPlayer;

export function LabPlayerGate({
  tracks,
  demo,
}: {
  tracks: PlayerTrack[];
  demo: boolean;
}) {
  const [Player, setPlayer] = useState<Player>();
  const [loading, setLoading] = useState(false);
  const root = useRef<HTMLElement>(null);
  usePlayerPlacement(root, !Player);

  if (Player) return <Player tracks={tracks} demo={demo} />;
  return (
    <aside
      ref={root}
      className="lab-player"
      aria-label="Music player"
      data-phase="closed"
      data-playing="false"
      data-no-trace
    >
      <button
        type="button"
        className="lab-player-toggle scoop"
        aria-label="Open music player"
        aria-expanded="false"
        aria-busy={loading}
        onClick={async () => {
          if (loading) return;
          setLoading(true);
          try {
            const { LabPlayer } = await import("./lab-player");
            announceOverlay("player");
            setPlayer(() => LabPlayer);
          } catch {
            setLoading(false);
          }
        }}
      >
        <span className="lab-player-equaliser" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
    </aside>
  );
}
