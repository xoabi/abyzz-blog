"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PlayerTrack } from "@/lib/music";
import { useLabPlayback, type PlayerSource } from "./use-lab-playback";
import "./lab-player.css";

export function LabPlayer({
  tracks,
  demo,
}: {
  tracks: PlayerTrack[];
  demo: boolean;
}) {
  if (process.env.NODE_ENV === "development" && demo) return <DemoPlayer />;
  if (!tracks.length) return null;
  return <MusicPlayer tracks={tracks} />;
}

function DemoPlayer() {
  const [queue, setQueue] = useState<PlayerSource[]>([]);
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    let live = true;
    let sources: PlayerSource[] = [];
    void import("./demo-tones").then(({ createDemoTones }) => {
      if (!live) return;
      sources = createDemoTones();
      setQueue(sources);
    });
    return () => {
      live = false;
      sources.forEach(({ url }) => URL.revokeObjectURL(url));
    };
  }, []);
  return queue.length ? <Player queue={queue} demo /> : null;
}

function MusicPlayer({ tracks }: { tracks: PlayerTrack[] }) {
  const [queue] = useState(() =>
    tracks.map((track) => ({ track, url: track.file }))
  );
  return <Player queue={queue} demo={false} />;
}

function time(seconds: number) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

const icons = {
  play: "M7 4l13 8-13 8z",
  pause: "M6 5h4v14H6zm8 0h4v14h-4z",
  previous: "M6 5h2v14H6zM20 5v14L9 12z",
  next: "M16 5h2v14h-2zM4 5v14l11-7z",
  close: "m6 5 6 6 6-6 1 1-6 6 6 6-1 1-6-6-6 6-1-1 6-6-6-6z",
};

function Glyph({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="currentColor"
    >
      <path d={icons[name]} />
    </svg>
  );
}

function Player({ queue, demo }: { queue: PlayerSource[]; demo: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const playKey = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  const {
    attachAudio,
    track,
    selection,
    duration,
    playing,
    engaged,
    error,
    play,
    pause,
    step,
    seek,
    changeVolume,
    mediaEvents,
  } = useLabPlayback(queue, demo);

  useLayoutEffect(() => {
    if (expanded) {
      opened.current = true;
      playKey.current?.focus({ preventScroll: true });
    } else if (opened.current) {
      trigger.current?.focus({ preventScroll: true });
    }
  }, [expanded]);

  useLayoutEffect(() => {
    const player = root.current;
    const footer = document.querySelector(".folio-footer");
    if (!player || !footer) return;
    const panel = player.querySelector(".lab-player-panel");
    let frame = 0;
    function align() {
      frame = 0;
      const rect = footer!.getBoundingClientRect();
      const floor = window.innerHeight - 22;
      const height = Math.max(player!.offsetHeight, panel?.scrollHeight ?? 0);
      const baseline = floor - height;
      const overlap =
        rect.left < player!.offsetLeft + player!.offsetWidth &&
        rect.right > player!.offsetLeft &&
        rect.top < floor + 8 &&
        rect.bottom > baseline - 8;
      const lower = rect.bottom + 8 - baseline;
      const lift = overlap
        ? lower <= 16
          ? -lower
          : Math.max(0, floor - rect.top + 8)
        : 0;
      player!.style.setProperty("--player-lift", lift + "px");
    }
    function queueAlignment() {
      if (!frame) frame = requestAnimationFrame(align);
    }
    const observer = new ResizeObserver(queueAlignment);
    observer.observe(player);
    observer.observe(footer);
    observer.observe(document.body);
    align();
    window.addEventListener("scroll", queueAlignment, { passive: true });
    window.addEventListener("resize", queueAlignment);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", queueAlignment);
      window.removeEventListener("resize", queueAlignment);
    };
  }, []);

  const percent = duration ? (selection.position / duration) * 100 : 0;

  return (
    <aside
      ref={root}
      className="lab-player"
      aria-label="Music player"
      data-playing={playing}
      data-expanded={expanded}
      data-no-trace
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          event.stopPropagation();
          setExpanded(false);
        }
      }}
    >
      <audio ref={attachAudio} preload="none" {...mediaEvents} />
      {!expanded && (
        <button
          ref={trigger}
          type="button"
          className="lab-player-toggle scoop"
          aria-label="Open music player"
          aria-controls="lab-player-controls"
          aria-expanded="false"
          onClick={() => setExpanded(true)}
        >
          <span className="lab-player-equaliser" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </button>
      )}
      <div
        id="lab-player-controls"
        className="lab-player-panel scoop"
        hidden={!expanded}
      >
        <div className="lab-player-title">
          <span
            className="lab-player-number scoop"
            aria-label={"Track " + (selection.index + 1)}
          >
            {String(selection.index + 1).padStart(2, "0")}
          </span>
          <div className="lab-player-credit">
            <strong>{track.title}</strong>
            <span>
              {track.artist} · {track.licence}
            </span>
          </div>
          <button
            type="button"
            className="lab-player-key lab-player-close scoop"
            aria-label="Close music player"
            aria-controls="lab-player-controls"
            aria-expanded="true"
            onClick={() => setExpanded(false)}
          >
            <Glyph name="close" />
          </button>
        </div>
        <div className="lab-player-transport">
          <button
            type="button"
            className="lab-player-key scoop"
            aria-label="Previous"
            onClick={() => step(-1)}
            disabled={queue.length < 2}
          >
            <Glyph name="previous" />
          </button>
          <button
            ref={playKey}
            type="button"
            className="lab-player-key lab-player-play scoop"
            aria-label={engaged ? "Pause" : "Play"}
            onClick={engaged ? pause : () => void play()}
          >
            <Glyph name={engaged ? "pause" : "play"} />
          </button>
          <button
            type="button"
            className="lab-player-key scoop"
            aria-label="Next"
            onClick={() => step(1)}
            disabled={queue.length < 2}
          >
            <Glyph name="next" />
          </button>
          <span className="lab-player-time">
            {time(selection.position)} / {duration ? time(duration) : "–:–"}
          </span>
        </div>
        <div className="lab-player-levels">
          <div className="lab-player-seek">
            <span className="lab-player-perforation" aria-hidden="true">
              <i style={{ width: percent + "%" }} />
            </span>
            <input
              type="range"
              aria-label="Seek"
              aria-valuetext={time(selection.position)}
              min="0"
              max={duration}
              step="any"
              value={duration ? selection.position : 0}
              disabled={!duration}
              onChange={(event) => seek(event.currentTarget.valueAsNumber)}
            />
          </div>
          <label className="lab-player-volume">
            <span>Volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={selection.volume}
              aria-valuetext={Math.round(selection.volume * 100) + "%"}
              onChange={(event) =>
                changeVolume(event.currentTarget.valueAsNumber)
              }
            />
          </label>
        </div>
        {error && (
          <p className="lab-player-error" role="status">
            {error}
          </p>
        )}
      </div>
    </aside>
  );
}
