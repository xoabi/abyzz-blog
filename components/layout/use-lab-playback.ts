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
import {
  createDemoEngine,
  createYouTubeEngine,
  type PlaybackEngine,
  type PlaybackEvent,
  type PlayerSource,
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
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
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

function videoFits() {
  return innerHeight >= 405 && (innerWidth >= 640 || innerHeight >= 730);
}

export function useLabPlayback(queue: PlayerSource[], demo: boolean) {
  const embedHost = useRef<HTMLDivElement>(null);
  const attachEmbed = useCallback((element: HTMLDivElement | null) => {
    embedHost.current = element;
  }, []);
  const engine = useRef<PlaybackEngine>(null);
  const current = useRef(initial);
  const memory = useRef<Memory>({ ...defaults, fields: {} });
  const intent = useRef(false);
  const generation = useRef(0);
  const loaded = useRef("");
  const failures = useRef(new Set<string>());
  const [unavailable, setUnavailable] = useState<ReadonlySet<string>>(
    new Set()
  );
  const [selection, setSelection] = useState(initial);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [activated, setActivated] = useState(false);
  const [tracksExpanded, setTracksExpanded] = useState(false);
  const [videoVisible, setVideoVisible] = useState(false);
  const [error, setError] = useState("");
  const key = demo ? "abyzz:player:demo" : "abyzz:player";
  const fields = useMemo(
    () => ({
      Alpha: queue.filter(({ track }) => track.field === "alpha"),
      Beta: queue.filter(({ track }) => track.field === "beta"),
    }),
    [queue]
  );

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

  function pause() {
    generation.current++;
    intent.current = false;
    sampleClock(true);
    engine.current?.pause();
    setEngaged(false);
    setPlaying(false);
  }

  function closeVideo() {
    pause();
    setVideoVisible(false);
  }

  async function play() {
    const chosen = current.current;
    const source = fields[chosen.field][chosen.index];
    if (
      !engine.current ||
      !source ||
      failures.current.has(source.track.videoId)
    )
      return;
    if (!demo && (document.hidden || !videoFits())) {
      setError(
        "Open the track on YouTube when there is no room for the video."
      );
      return;
    }
    const attempt = ++generation.current;
    intent.current = true;
    setEngaged(true);
    setActivated(true);
    setError("");
    if (!demo) setVideoVisible(true);
    try {
      if (!demo) await new Promise(requestAnimationFrame);
      if (attempt !== generation.current) return;
      loaded.current = source.track.videoId;
      await engine.current?.play(source, chosen.position);
    } catch (reason) {
      if (attempt !== generation.current) return;
      intent.current = false;
      setEngaged(false);
      setPlaying(false);
      setVideoVisible(false);
      if ((reason as Error)?.name !== "AbortError")
        setError(
          "Playback could not start. Try again or open the track on YouTube."
        );
    }
  }

  function nextPlayable(field: MusicField, start: number, direction: number) {
    const list = fields[field];
    for (let offset = 1; offset <= list.length; offset++) {
      const index =
        (start + direction * offset + list.length * 2) % list.length;
      const source = list[index];
      if (source && !failures.current.has(source.track.videoId)) return index;
    }
    return -1;
  }

  function loadSelection(next: Selection, start: boolean) {
    pause();
    loaded.current = "";
    setDuration(0);
    setError("");
    update(next);
    if (start) void play();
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
    loadSelection({ ...selection, index, position: 0 }, intent.current);
  }

  function step(direction: number) {
    const { field, index } = current.current;
    const candidate = nextPlayable(field, index, direction);
    if (candidate >= 0) selectTrack(candidate);
  }

  function switchField(field: MusicField) {
    if (current.current.field === field) return;
    const resume = intent.current;
    const remembered = recall(fields[field], field, memory.current);
    const index = resume ? nextPlayable(field, -1, 1) : remembered.index;
    loadSelection(
      resume && index >= 0 ? { ...remembered, index, position: 0 } : remembered,
      resume && index >= 0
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
        intent.current = true;
        setPlaying(true);
        setEngaged(true);
        sampleClock();
        break;
      case "waiting":
        setPlaying(false);
        break;
      case "paused":
        if (loaded.current) {
          intent.current = false;
          setPlaying(false);
          setEngaged(false);
          sampleClock(true);
        }
        break;
      case "ended":
        intent.current = false;
        setPlaying(false);
        setEngaged(false);
        engine.current?.seek(0);
        update({ ...current.current, position: 0 });
        break;
      case "blocked":
        intent.current = false;
        setPlaying(false);
        setEngaged(false);
        setError("Press Play in the YouTube player to continue.");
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
        loadSelection(
          index >= 0 ? { ...selected, index, position: 0 } : selected,
          index >= 0 && intent.current
        );
        if (index < 0) setVideoVisible(false);
        break;
      }
    }
  });

  const pauseIfHidden = useEffectEvent(() => {
    if (!demo && document.hidden) pause();
  });
  const fitVideo = useEffectEvent(() => {
    if (videoVisible && !videoFits()) closeVideo();
  });
  useEffect(() => {
    const notify = (event: PlaybackEvent) => handleEngine(event);
    const playback = demo
      ? createDemoEngine(notify)
      : createYouTubeEngine(() => embedHost.current, notify);
    engine.current = playback;
    const frame = requestAnimationFrame(() => {
      memory.current = readMemory(key);
      const saved = recall(fields.Alpha, "Alpha", memory.current);
      current.current = saved;
      setSelection(saved);
      setTracksExpanded(memory.current.expanded);
      playback.setVolume(saved.volume);
    });
    const flush = () => save(current.current);
    const visibility = () => pauseIfHidden();
    const resize = () => fitVideo();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("resize", resize);
      playback.destroy();
      engine.current = null;
    };
  }, [demo, fields, key, save]);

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
    error: emptyField
      ? "No tracks in this field are available in the embed."
      : error,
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
  };
}
