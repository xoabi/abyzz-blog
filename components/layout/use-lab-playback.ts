"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MusicField } from "@/lib/music";
import type {
  PlaybackEngine,
  PlaybackEvent,
  PlayerSource,
} from "./playback-engine";

export type { PlayerSource } from "./playback-engine";

type Selection = {
  field: MusicField;
  index: number;
  position: number;
  volume: number;
};
type Bookmark = { videoId?: string; position: number };
type Memory = {
  volume: number;
  expanded: boolean;
  fields: Partial<Record<MusicField, Bookmark>>;
};
const initial: Selection = {
  field: "Alpha",
  index: 0,
  position: 0,
  volume: 0.65,
};
const defaults: Memory = {
  volume: initial.volume,
  expanded: false,
  fields: {},
};
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

function readMemory(key: string): Memory {
  try {
    const raw =
      typeof window === "undefined" ? null : localStorage.getItem(key);
    const data = JSON.parse(raw ?? "null");
    return {
      volume: Number.isFinite(data?.volume)
        ? clamp(data.volume, 1)
        : initial.volume,
      expanded: data?.expanded === true,
      fields:
        data?.fields && typeof data.fields === "object" ? data.fields : {},
    };
  } catch {
    return { ...defaults, fields: {} };
  }
}

function recall(
  queue: PlayerSource[],
  field: MusicField,
  memory: Memory
): Selection {
  const last = memory.fields[field];
  const index = queue.findIndex(({ track }) => track.videoId === last?.videoId);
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
  const key = demo ? "abyzz:player:demo" : "abyzz:player";
  const fields = useMemo(
    () => ({
      Alpha: queue.filter(({ track }) => track.field === "alpha"),
      Beta: queue.filter(({ track }) => track.field === "beta"),
    }),
    [queue]
  );
  const [saved] = useState(() => readMemory(key));
  const [selection, setSelection] = useState(() =>
    recall(fields.Alpha, "Alpha", saved)
  );
  const current = useRef(selection);
  const memory = useRef<Memory>({ ...saved, fields: { ...saved.fields } });
  const embedHost = useRef<HTMLDivElement>(null);
  const attachEmbed = useCallback((element: HTMLDivElement | null) => {
    embedHost.current = element;
  }, []);
  const engine = useRef<PlaybackEngine>(null);
  const pendingEngine = useRef<Promise<PlaybackEngine | null>>(null);
  const desiredPlaying = useRef(false);
  const wasHidden = useRef(false);
  const hiddenCheck = useRef<number | undefined>(undefined);
  const playbackRequested = useRef(false);
  const generation = useRef(0);
  const loaded = useRef("");
  const failures = useRef(new Set<string>());
  const [unavailable, setUnavailable] = useState<ReadonlySet<string>>(
    new Set()
  );
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [activated, setActivated] = useState(false);
  const [tracksExpanded, setTracksExpanded] = useState(saved.expanded);
  const [error, setError] = useState("");

  const save = useCallback(
    (next: Selection) => {
      const videoId = fields[next.field][next.index]?.track.videoId;
      memory.current.volume = next.volume;
      if (videoId)
        memory.current.fields[next.field] = {
          videoId,
          position: next.position,
        };
      try {
        localStorage.setItem(key, JSON.stringify(memory.current));
      } catch {
        /* Storage is optional. */
      }
    },
    [fields, key]
  );

  function update(next: Selection, persist = true) {
    current.current = next;
    setSelection(next);
    if (persist) save(next);
  }

  function toggleTracks() {
    memory.current.expanded = !memory.current.expanded;
    setTracksExpanded(memory.current.expanded);
    save(current.current);
  }

  function sampleClock(flush = false) {
    const clock = engine.current?.clock();
    if (!clock?.duration || !Number.isFinite(clock.duration) || !loaded.current)
      return;
    const position = clamp(clock.position, clock.duration);
    setDuration(clock.duration);
    update(
      { ...current.current, position },
      flush || Math.floor(position) !== Math.floor(current.current.position)
    );
  }

  function updateHiddenCheck() {
    if (document.hidden && desiredPlaying.current) {
      hiddenCheck.current ??= window.setInterval(() => {
        const playback = engine.current;
        if (document.hidden && desiredPlaying.current && playback?.isPlaying())
          playback.pause();
      }, 2000);
    } else {
      window.clearInterval(hiddenCheck.current);
      hiddenCheck.current = undefined;
    }
  }

  function suspendPlayback(savePosition = true) {
    generation.current++;
    if (savePosition) sampleClock(true);
    engine.current?.pause();
    setEngaged(false);
    setPlaying(false);
  }

  function pause() {
    desiredPlaying.current = false;
    updateHiddenCheck();
    suspendPlayback();
  }

  async function requestTrack() {
    const chosen = current.current;
    const source = fields[chosen.field][chosen.index];
    if (!source || failures.current.has(source.track.videoId)) return;
    const attempt = ++generation.current;
    const start = desiredPlaying.current && !document.hidden;
    setEngaged(start);
    try {
      const playback = engine.current ?? (await pendingEngine.current);
      if (attempt !== generation.current) return;
      if (!playback) throw new Error("Playback engine is unavailable");
      loaded.current = source.track.videoId;
      await playback.load(source, chosen.position, start);
    } catch (reason) {
      if (attempt !== generation.current) return;
      if (document.hidden) return;
      pause();
      const name = (reason as Error)?.name;
      if (name !== "AbortError" && name !== "NotAllowedError")
        setError("Playback could not start. Try again.");
    }
  }

  function play() {
    playbackRequested.current = true;
    desiredPlaying.current = true;
    setActivated(true);
    setError("");
    updateHiddenCheck();
    void requestTrack();
  }

  function nextPlayable(field: MusicField, start: number, direction: number) {
    const list = fields[field];
    const currentVideo = list[start]?.track.videoId;
    for (let offset = 1; offset <= list.length; offset++) {
      const index =
        (start + direction * offset + list.length * 2) % list.length;
      const source = list[index];
      if (
        source &&
        source.track.videoId !== currentVideo &&
        !failures.current.has(source.track.videoId)
      )
        return index;
    }
    return -1;
  }

  function loadSelection(next: Selection, savePosition = true) {
    suspendPlayback(savePosition);
    loaded.current = "";
    setDuration(0);
    setError("");
    update(next);
    if (playbackRequested.current) void requestTrack();
  }

  function selectTrack(index: number) {
    const selection = current.current;
    const source = fields[selection.field][index];
    if (
      !source ||
      failures.current.has(source.track.videoId) ||
      index === selection.index
    )
      return;
    loadSelection({ ...selection, index, position: 0 });
  }

  function step(direction: number) {
    const { field, index } = current.current;
    const candidate = nextPlayable(field, index, direction);
    if (candidate >= 0) selectTrack(candidate);
  }

  function switchField(field: MusicField) {
    if (current.current.field === field) return;
    const resume = desiredPlaying.current;
    const remembered = recall(fields[field], field, memory.current);
    const index = resume ? nextPlayable(field, -1, 1) : remembered.index;
    if (index < 0) pause();
    loadSelection(
      resume && index >= 0 ? { ...remembered, index, position: 0 } : remembered
    );
  }

  function seek(time: number) {
    if (!duration || !Number.isFinite(time)) return;
    const position = clamp(time, duration);
    engine.current?.seek(position);
    update({ ...current.current, position });
  }

  function changeVolume(volume: number) {
    engine.current?.setVolume(volume);
    update({ ...current.current, volume });
  }

  const handleEngine = useEffectEvent((event: PlaybackEvent) => {
    switch (event.state) {
      case "playing":
        if (!desiredPlaying.current || document.hidden) {
          engine.current?.pause();
          break;
        }
        setPlaying(true);
        setEngaged(true);
        sampleClock();
        break;
      case "waiting":
        if (document.hidden || !desiredPlaying.current) engine.current?.pause();
        setPlaying(false);
        break;
      case "paused":
        // The engine can pause while cueing. Only a user action changes intent.
        if (!engine.current?.isPlaying()) setPlaying(false);
        break;
      case "ended": {
        if (loaded.current !== event.videoId) return;
        const selected = current.current;
        const index = nextPlayable(selected.field, selected.index, 1);
        if (index < 0) {
          pause();
          break;
        }
        loadSelection({ ...selected, index, position: 0 }, false);
        break;
      }
      case "blocked":
        if (document.hidden) engine.current?.pause();
        else pause();
        break;
      case "unavailable": {
        const selected = current.current;
        if (
          fields[selected.field][selected.index]?.track.videoId !==
          event.videoId
        )
          return;
        failures.current.add(event.videoId);
        setUnavailable(new Set(failures.current));
        const index = nextPlayable(selected.field, selected.index, 1);
        if (index >= 0)
          loadSelection({ ...selected, index, position: 0 }, false);
        else pause();
        break;
      }
    }
  });

  const syncVisibility = useEffectEvent(() => {
    if (document.hidden) {
      if (!wasHidden.current) suspendPlayback();
      else if (engine.current?.isPlaying()) engine.current.pause();
      wasHidden.current = true;
    } else if (wasHidden.current) {
      wasHidden.current = false;
      if (desiredPlaying.current) void requestTrack();
    }
    updateHiddenCheck();
  });
  useEffect(() => {
    let disposed = false;
    const notify = (event: PlaybackEvent) => handleEngine(event);
    pendingEngine.current = import("./playback-engine")
      .then(async ({ createDemoEngine, createYouTubeEngine }) => {
        const tones =
          process.env.NODE_ENV === "development" && demo
            ? await import("./demo-tones")
            : null;
        if (disposed) return null;
        const playback = tones
          ? createDemoEngine(notify, tones.createDemoTone)
          : createYouTubeEngine(() => embedHost.current, notify);
        engine.current = playback;
        playback.setVolume(current.current.volume);
        return playback;
      })
      .catch(() => null);
    return () => {
      disposed = true;
      engine.current?.destroy();
      engine.current = null;
      pendingEngine.current = null;
    };
  }, [demo]);

  useEffect(() => {
    const flush = () => save(current.current);
    const visibility = () => syncVisibility();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("focus", visibility);
    visibility();
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("focus", visibility);
      window.clearInterval(hiddenCheck.current);
      hiddenCheck.current = undefined;
    };
  }, [save]);

  const poll = useEffectEvent(() => sampleClock());
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => poll(), 250);
    return () => window.clearInterval(timer);
  }, [playing]);

  const hardwareAction = useEffectEvent(
    (action: MediaSessionAction, detail: MediaSessionActionDetails) => {
      switch (action) {
        case "play":
          void play();
          break;
        case "pause":
        case "stop":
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
          seek(current.current.position - (detail.seekOffset ?? 10));
          break;
        case "seekforward":
          seek(current.current.position + (detail.seekOffset ?? 10));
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
      "stop",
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
        ? new MediaMetadata({ title: track.title, artist: track.artist })
        : null;
    navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [activated, track, playing]);

  const emptyField =
    fieldQueue.length > 0 &&
    fieldQueue.every(({ track }) => unavailable.has(track.videoId));
  return {
    attachEmbed,
    track,
    fieldQueue,
    switchField,
    selectTrack,
    selection,
    duration,
    playing,
    engaged,
    error: emptyField ? "No tracks in this field are available." : error,
    play,
    pause,
    step,
    seek,
    changeVolume,
    unavailable,
    tracksExpanded,
    toggleTracks,
  };
}
