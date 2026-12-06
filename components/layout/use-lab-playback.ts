"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import type { MusicField, PlayerTrack } from "@/lib/music";

export type PlayerSource = { track: PlayerTrack; url: string };

type TrackMemory = { slug?: string; position: number };
type Memory = {
  volume: number;
  fields: Partial<Record<MusicField, TrackMemory>>;
};
type Selection = {
  field: MusicField;
  index: number;
  position: number;
  volume: number;
};
const initial: Selection = {
  field: "Alpha",
  index: 0,
  position: 0,
  volume: 0.65,
};
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

function readMemory(key: string): Memory {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    return {
      fields: saved?.fields ?? {},
      volume: Number.isFinite(saved?.volume)
        ? clamp(saved.volume, 1)
        : initial.volume,
    };
  } catch {
    return { fields: {}, volume: initial.volume };
  }
}

function recall(
  queue: PlayerSource[],
  field: MusicField,
  memory: Memory
): Selection {
  const last = memory.fields[field];
  const index = queue.findIndex(({ track }) => track.slug === last?.slug);
  return {
    field,
    index: Math.max(0, index),
    position:
      index >= 0 && last && Number.isFinite(last.position)
        ? Math.max(0, last.position)
        : 0,
    volume: memory.volume,
  };
}

export function useLabPlayback(queue: PlayerSource[], demo: boolean) {
  const audio = useRef<HTMLAudioElement>(null);
  const attachAudio = useCallback((element: HTMLAudioElement | null) => {
    audio.current = element;
  }, []);
  const current = useRef<Selection>(initial);
  const memory = useRef<Memory>({ volume: initial.volume, fields: {} });
  const request = useRef(0);
  const awaitingMetadata = useRef(false);
  const [selection, setSelection] = useState(initial);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [activated, setActivated] = useState(false);
  const [error, setError] = useState("");
  const key = demo ? "abyzz:player:demo" : "abyzz:player";
  const fields = useMemo(
    () => ({
      Alpha: queue.filter(({ track }) => track.field === "Alpha"),
      Beta: queue.filter(({ track }) => track.field === "Beta"),
    }),
    [queue]
  );

  const save = useCallback(
    (next: Selection) => {
      const slug = fields[next.field][next.index]?.track.slug;
      memory.current.volume = next.volume;
      if (slug)
        memory.current.fields[next.field] = { slug, position: next.position };
      try {
        localStorage.setItem(key, JSON.stringify(memory.current));
      } catch {
        // Playback remains available when storage is blocked.
      }
    },
    [fields, key]
  );

  function update(next: Selection, persist = true) {
    current.current = next;
    setSelection(next);
    if (persist) save(next);
  }

  useEffect(() => {
    const media = audio.current;
    const frame = requestAnimationFrame(() => {
      memory.current = readMemory(key);
      const saved = recall(fields.Alpha, "Alpha", memory.current);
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
      save({ ...current.current, position: media.currentTime });
    }
    window.addEventListener("pagehide", storePosition);
    document.addEventListener("visibilitychange", flush);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pagehide", storePosition);
      document.removeEventListener("visibilitychange", flush);
    };
  }, [key, fields, save]);

  async function play() {
    const media = audio.current;
    const source = fields[current.current.field][current.current.index];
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

  function loadSelection(next: Selection, start: boolean) {
    const media = audio.current;
    if (!media) return;
    pause();
    awaitingMetadata.current = true;
    if (media.hasAttribute("src")) {
      media.removeAttribute("src");
      media.load();
    }
    setPlaying(false);
    setDuration(0);
    setError("");
    update(next);
    if (start) void play();
  }

  function selectTrack(index: number, explicitlyPlay = false) {
    const media = audio.current;
    if (!media || !fields[current.current.field][index]) return;
    if (current.current.index === index) {
      if (explicitlyPlay) void play();
      return;
    }
    loadSelection(
      { ...current.current, index, position: 0 },
      explicitlyPlay || !media.paused
    );
  }

  function step(direction: number) {
    const { field, index } = current.current;
    const length = fields[field].length;
    if (length > 1) selectTrack((index + direction + length) % length);
  }

  function switchField(field: MusicField) {
    const media = audio.current;
    if (!media || current.current.field === field) return;
    const resume = !media.paused;
    const position =
      media.readyState && !awaitingMetadata.current
        ? media.currentTime
        : current.current.position;
    save({ ...current.current, position });
    const next = resume
      ? { ...current.current, field, index: 0, position: 0 }
      : recall(fields[field], field, memory.current);
    loadSelection(next, resume && fields[field].length > 0);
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

  const fieldQueue = fields[selection.field];
  const track = fieldQueue[selection.index]?.track;
  useEffect(() => {
    if (!activated || !("mediaSession" in navigator)) return;
    if (typeof MediaMetadata !== "undefined")
      navigator.mediaSession.metadata = track
        ? new MediaMetadata({
            title: track.title,
            artist: track.artist,
          })
        : null;
  }, [activated, track]);

  useEffect(() => {
    if (activated && "mediaSession" in navigator)
      navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [activated, playing]);

  return {
    attachAudio,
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
