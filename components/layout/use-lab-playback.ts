"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useCallback,
} from "react";
import type { PlayerTrack } from "@/lib/music";

export type PlayerSource = { track: PlayerTrack; url: string };

type Selection = { index: number; position: number; volume: number };
const initial = { index: 0, position: 0, volume: 0.65 };
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

function readSelection(queue: PlayerSource[], key: string): Selection {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!saved) return initial;
    const index = queue.findIndex(({ track }) => track.file === saved.file);
    return {
      index: Math.max(0, index),
      position:
        index >= 0 && Number.isFinite(saved.position)
          ? Math.max(0, saved.position)
          : 0,
      volume: Number.isFinite(saved.volume)
        ? clamp(saved.volume, 1)
        : initial.volume,
    };
  } catch {
    return initial;
  }
}

export function useLabPlayback(queue: PlayerSource[], demo: boolean) {
  const audio = useRef<HTMLAudioElement>(null);
  const attachAudio = useCallback((element: HTMLAudioElement | null) => {
    audio.current = element;
  }, []);
  const current = useRef<Selection>(initial);
  const request = useRef(0);
  const awaitingMetadata = useRef(false);
  const [selection, setSelection] = useState(initial);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [activated, setActivated] = useState(false);
  const [error, setError] = useState("");
  const key = demo ? "abyzz:player:demo" : "abyzz:player";

  function save(next: Selection) {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ ...next, file: queue[next.index]?.track.file })
      );
    } catch {
      // Playback remains available when storage is blocked.
    }
  }

  function update(next: Selection, persist = true) {
    current.current = next;
    setSelection(next);
    if (persist) save(next);
  }

  useEffect(() => {
    const media = audio.current;
    const frame = requestAnimationFrame(() => {
      const saved = readSelection(queue, key);
      current.current = saved;
      setSelection(saved);
      if (media) media.volume = saved.volume;
    });
    function flush() {
      if (document.visibilityState !== "hidden") return;
      storePosition();
    }
    function storePosition() {
      if (!media?.readyState || awaitingMetadata.current) return;
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            ...current.current,
            position: media.currentTime,
            file: queue[current.current.index]?.track.file,
          })
        );
      } catch {
        // Storage is optional.
      }
    }
    window.addEventListener("pagehide", storePosition);
    document.addEventListener("visibilitychange", flush);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pagehide", storePosition);
      document.removeEventListener("visibilitychange", flush);
    };
  }, [key, queue]);

  async function play() {
    const media = audio.current;
    const source = queue[current.current.index];
    if (!media || !source) return;
    const attempt = ++request.current;
    setActivated(true);
    setEngaged(true);
    setError("");
    if (media.getAttribute("src") !== source.url) {
      awaitingMetadata.current = true;
      media.src = source.url;
    }
    try {
      await media.play();
    } catch (reason) {
      if (
        attempt === request.current &&
        (reason as Error)?.name !== "AbortError"
      ) {
        setEngaged(false);
        setError("Could not play this track.");
      }
    }
  }

  function pause() {
    request.current++;
    setEngaged(false);
    audio.current?.pause();
  }

  function step(direction: number) {
    const media = audio.current;
    if (!media || queue.length < 2) return;
    const resume = !media.paused;
    pause();
    awaitingMetadata.current = true;
    if (media.hasAttribute("src")) {
      media.removeAttribute("src");
      media.load();
    }
    setPlaying(false);
    setDuration(0);
    setError("");
    const index =
      (current.current.index + direction + queue.length) % queue.length;
    update({ ...current.current, index, position: 0 });
    if (resume) void play();
  }

  function seek(time: number) {
    const media = audio.current;
    if (!media?.readyState || !Number.isFinite(media.duration)) return;
    const position = clamp(time, media.duration);
    media.currentTime = position;
    update({ ...current.current, position });
  }

  function changeVolume(value: number) {
    if (audio.current) audio.current.volume = value;
    update({ ...current.current, volume: value });
  }

  function metadataLoaded() {
    const media = audio.current;
    if (!media?.readyState || !Number.isFinite(media.duration)) return;
    const start = current.current.position;
    awaitingMetadata.current = false;
    setDuration(media.duration);
    if (start) seek(start >= media.duration ? 0 : start);
  }

  function trackTime(flush = false) {
    const media = audio.current;
    if (!media?.readyState || awaitingMetadata.current) return;
    const position = media.currentTime;
    update(
      { ...current.current, position },
      flush || Math.floor(position) !== Math.floor(current.current.position)
    );
  }

  const hardwareAction = useEffectEvent(
    (action: MediaSessionAction, detail: MediaSessionActionDetails) => {
      switch (action) {
        case "play":
          void play();
          break;
        case "pause":
          pause();
          break;
        case "previoustrack":
          step(-1);
          break;
        case "nexttrack":
          step(1);
          break;
        case "seekto":
          if (detail.seekTime !== undefined) seek(detail.seekTime);
          break;
        case "seekbackward":
          seek((audio.current?.currentTime ?? 0) - (detail.seekOffset ?? 10));
          break;
        case "seekforward":
          seek((audio.current?.currentTime ?? 0) + (detail.seekOffset ?? 10));
          break;
      }
    }
  );

  useEffect(() => {
    if (!activated || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    const actions: MediaSessionAction[] = [
      "play",
      "pause",
      "previoustrack",
      "nexttrack",
      "seekto",
      "seekbackward",
      "seekforward",
    ];
    const supported = actions.filter((action) => {
      try {
        session.setActionHandler(action, (detail) =>
          hardwareAction(action, detail)
        );
        return true;
      } catch {
        return false;
      }
    });
    return () => {
      supported.forEach((action) => session.setActionHandler(action, null));
      session.metadata = null;
      session.playbackState = "none";
    };
  }, [activated]);

  const track = queue[selection.index]!.track;
  useEffect(() => {
    if (!activated || !("mediaSession" in navigator)) return;
    if (typeof MediaMetadata !== "undefined")
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
      });
  }, [activated, track]);

  useEffect(() => {
    if (activated && "mediaSession" in navigator)
      navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [activated, playing]);

  return {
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
    mediaEvents: {
      onLoadedMetadata: metadataLoaded,
      onTimeUpdate: () => trackTime(),
      onPlaying: () => setPlaying(true),
      onWaiting: () => setPlaying(false),
      onPause: () => {
        if (!audio.current?.paused) return;
        setEngaged(false);
        setPlaying(false);
        trackTime(true);
      },
      onEnded: () => {
        setEngaged(false);
        setPlaying(false);
        seek(0);
      },
      onError: () => {
        if (audio.current?.hasAttribute("src")) {
          setEngaged(false);
          setPlaying(false);
          setError("Could not play this track.");
        }
      },
    },
  };
}
