"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/lib/reduced-motion";
import type { PlayerTrack } from "@/lib/music";
import { useLabPlayback, type PlayerSource } from "./use-lab-playback";
import { announceOverlay, overlayOpened } from "./overlay-events";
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
      sources.forEach(({ url }) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);
  return queue.length ? <Player queue={queue} demo /> : null;
}

function MusicPlayer({ tracks }: { tracks: PlayerTrack[] }) {
  const [queue] = useState(() => tracks.map((track) => ({ track })));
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
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const expanded = phase !== "closed";
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  const revealTracks = useRef(false);
  const restoreKey = useRef(true);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const {
    attachEmbed,
    track,
    fieldQueue,
    switchField,
    selectTrack,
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
    videoVisible,
    closeVideo,
    unavailable,
    tracksExpanded,
    toggleTracks,
  } = useLabPlayback(queue, demo);

  const finishClose = useCallback(() => {
    clearTimeout(closeTimer.current);
    closeTimer.current = undefined;
    setPhase("closed");
  }, []);
  const dismiss = useCallback(() => {
    if (phase !== "open") return;
    if (reduced) finishClose();
    else {
      setPhase("closing");
      closeTimer.current = setTimeout(finishClose, 200);
    }
  }, [phase, reduced, finishClose]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const closeVideoForSettings = useEffectEvent(() => closeVideo());
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    const frame = requestAnimationFrame(dismiss);
    return () => cancelAnimationFrame(frame);
  }, [dismiss, pathname]);

  useEffect(() => {
    if (phase === "closed") return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        dismiss();
    }
    function escape(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== "Escape" || phase !== "open")
        return;
      event.preventDefault();
      dismiss();
    }
    function closeForSettings(event: Event) {
      if ((event as CustomEvent).detail !== "settings") return;
      restoreKey.current = false;
      dismiss();
    }
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    document.addEventListener(overlayOpened, closeForSettings);
    window.addEventListener("hashchange", dismiss);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
      document.removeEventListener(overlayOpened, closeForSettings);
      window.removeEventListener("hashchange", dismiss);
    };
  }, [dismiss, phase]);

  useEffect(() => {
    if (!videoVisible) return;
    function settingsOpened(event: Event) {
      if ((event as CustomEvent).detail === "settings") closeVideoForSettings();
    }
    document.addEventListener(overlayOpened, settingsOpened);
    return () => document.removeEventListener(overlayOpened, settingsOpened);
  }, [videoVisible]);

  useLayoutEffect(() => {
    if (expanded) {
      opened.current = true;
      root.current
        ?.querySelector<HTMLButtonElement>(".lab-player-fields button")
        ?.focus({ preventScroll: true });
    } else if (opened.current && restoreKey.current) {
      trigger.current?.focus({ preventScroll: true });
    }
  }, [expanded]);

  useLayoutEffect(() => {
    if (!tracksExpanded || !revealTracks.current) return;
    revealTracks.current = false;
    const panel = root.current?.querySelector(".lab-player-panel");
    const row = panel?.querySelector(".lab-player-queue li");
    if (!panel || !row) return;
    panel.scrollTop += Math.max(
      0,
      row.getBoundingClientRect().bottom -
        panel.getBoundingClientRect().bottom +
        6
    );
  }, [tracksExpanded]);

  useLayoutEffect(() => {
    const player = root.current;
    const footer = document.querySelector(".folio-footer");
    if (!player || !footer) return;
    const page = document.documentElement;
    let frame = 0;
    function align() {
      frame = 0;
      const rect = footer!.getBoundingClientRect();
      const floor = window.innerHeight - 22;
      const panel = player!.querySelector(".lab-player-panel");
      const height = panel
        ? Math.min(panel.scrollHeight, Math.max(48, innerHeight - 140), 560)
        : player!.offsetHeight;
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
      page.style.setProperty("--player-lift", lift + "px");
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
      page.style.removeProperty("--player-lift");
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
      data-phase={phase}
      data-no-trace
    >
      {!demo && (
        <section
          className="lab-player-video"
          aria-label="YouTube video"
          hidden={!videoVisible}
        >
          <div className="lab-video-heading">
            <span>YouTube video</span>
            <button
              type="button"
              className="lab-player-key scoop"
              aria-label="Close video"
              onClick={closeVideo}
            >
              <Glyph name="close" />
            </button>
          </div>
          <div ref={attachEmbed} className="lab-video-mount" />
        </section>
      )}
      {!expanded && (
        <button
          ref={trigger}
          type="button"
          className="lab-player-toggle scoop"
          aria-label="Open music player"
          aria-controls="lab-player-controls"
          aria-expanded="false"
          onClick={() => {
            announceOverlay("player");
            restoreKey.current = true;
            setPhase("open");
          }}
        >
          <span className="lab-player-equaliser" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </button>
      )}
      {expanded && (
        <div
          id="lab-player-controls"
          className="lab-player-panel scoop"
          data-closing={phase === "closing"}
          inert={phase === "closing"}
          onAnimationEnd={(event) => {
            if (
              event.target === event.currentTarget &&
              event.animationName === "player-close"
            )
              finishClose();
          }}
        >
          <div
            className="lab-player-fields"
            role="group"
            aria-label="Playlist field"
          >
            {(["Alpha", "Beta"] as const).map((field) => (
              <button
                key={field}
                className="lab-player-key scoop"
                type="button"
                aria-pressed={selection.field === field}
                onClick={() => switchField(field)}
              >
                {field}
              </button>
            ))}
            <button
              type="button"
              className="lab-player-key lab-player-close scoop"
              aria-label="Close music player"
              onClick={dismiss}
            >
              <Glyph name="close" />
            </button>
          </div>
          <p className="lab-player-field-caption">
            {selection.field === "Alpha" ? "my songs" : "Steins;Gate"}
          </p>
          <div className="lab-player-title">
            <span
              className="lab-player-number scoop"
              aria-label={"Track " + (selection.index + 1)}
            >
              {track ? String(selection.index + 1).padStart(2, "0") : "–"}
            </span>
            <div className="lab-player-credit">
              <strong>{track?.title ?? "No tracks in this field."}</strong>
              {track && <span>{track.artist}</span>}
            </div>
          </div>
          <div className="lab-player-transport">
            <button
              type="button"
              className="lab-player-key scoop"
              aria-label="Previous"
              onClick={() => step(-1)}
              disabled={fieldQueue.length < 2}
            >
              <Glyph name="previous" />
            </button>
            <button
              type="button"
              className="lab-player-key lab-player-play scoop"
              aria-label={engaged ? "Pause" : "Play"}
              disabled={!track || unavailable.has(track.videoId)}
              onClick={engaged ? pause : () => void play()}
            >
              <Glyph name={engaged ? "pause" : "play"} />
            </button>
            <button
              type="button"
              className="lab-player-key scoop"
              aria-label="Next"
              onClick={() => step(1)}
              disabled={fieldQueue.length < 2}
            >
              <Glyph name="next" />
            </button>
            <span className="lab-player-time">
              {time(selection.position)} / {duration ? time(duration) : "–:–"}
            </span>
          </div>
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
          <div className="lab-player-volume">
            <button
              className="lab-player-key scoop"
              type="button"
              aria-label={selection.volume ? "Mute" : "Unmute"}
              onClick={() => changeVolume(selection.volume ? 0 : 0.65)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 9h4l5-4v14l-5-4H4z" />
                <path
                  d={
                    selection.volume
                      ? "M16 9q3 3 0 6m3-8q5 5 0 10"
                      : "m16 10 4 4m0-4-4 4"
                  }
                />
              </svg>
            </button>
            <input
              type="range"
              aria-label="Volume"
              min="0"
              max="1"
              step="0.05"
              value={selection.volume}
              aria-valuetext={Math.round(selection.volume * 100) + "%"}
              onChange={(event) =>
                changeVolume(event.currentTarget.valueAsNumber)
              }
            />
          </div>
          {error && (
            <p className="lab-player-error" role="status">
              {error}
            </p>
          )}
          {fieldQueue.length > 0 && (
            <button
              className="lab-player-key lab-player-tracks scoop"
              type="button"
              aria-expanded={tracksExpanded}
              aria-controls="lab-player-track-list"
              onClick={() => {
                revealTracks.current = !tracksExpanded;
                toggleTracks();
              }}
            >
              Tracks ({fieldQueue.length})
            </button>
          )}
          {tracksExpanded && fieldQueue.length > 0 && (
            <ol
              id="lab-player-track-list"
              className="lab-player-queue"
              aria-label={selection.field + " track list"}
            >
              {fieldQueue.map(({ track: item }, index) => (
                <li key={item.videoId}>
                  <button
                    type="button"
                    aria-current={
                      index === selection.index ? "true" : undefined
                    }
                    disabled={unavailable.has(item.videoId)}
                    onClick={() => selectTrack(index)}
                  >
                    <span className="index-number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span title={item.title}>{item.title}</span>
                  </button>
                  {unavailable.has(item.videoId) && (
                    <span className="lab-track-unavailable">
                      Unavailable in embed
                    </span>
                  )}
                  {!demo && (
                    <a
                      href={`https://www.youtube.com/watch?v=${item.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={item.title + " on YouTube"}
                    >
                      YouTube
                    </a>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </aside>
  );
}
