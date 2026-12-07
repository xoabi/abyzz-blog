import type { PlayerTrack } from "@/lib/music";

export type PlayerSource = { track: PlayerTrack };
export type PlaybackEvent =
  | { state: "playing" | "waiting" | "paused" | "ended" | "blocked" }
  | { state: "unavailable"; videoId: string };

export interface PlaybackEngine {
  play(source: PlayerSource, position: number): Promise<void>;
  pause(): void;
  seek(position: number): void;
  setVolume(volume: number): void;
  clock(): { position: number; duration: number };
  destroy(): void;
}

type Notify = (event: PlaybackEvent) => void;

export function createDemoEngine(
  notify: Notify,
  createTone: (id: string) => string
): PlaybackEngine {
  const sound = new Audio();
  const urls = new Map<string, string>();
  sound.preload = "none";
  let resumeAt = 0;
  sound.onloadedmetadata = () => {
    sound.currentTime = resumeAt < sound.duration ? resumeAt : 0;
  };
  sound.onplaying = () => notify({ state: "playing" });
  sound.onpause = () => {
    if (sound.paused && !sound.ended) notify({ state: "paused" });
  };
  sound.onwaiting = () => notify({ state: "waiting" });
  sound.onended = () => notify({ state: "ended" });
  return {
    async play(source, position) {
      const id = source.track.videoId;
      let url = urls.get(id);
      if (!url) {
        url = createTone(id);
        urls.set(id, url);
      }
      if (sound.getAttribute("src") !== url) {
        resumeAt = position;
        sound.src = url;
      } else if (
        sound.readyState &&
        Math.abs(sound.currentTime - position) > 0.5
      ) {
        sound.currentTime = position;
      }
      await sound.play();
    },
    pause: () => sound.pause(),
    seek: (position) => {
      if (sound.readyState) sound.currentTime = position;
    },
    setVolume: (volume) => {
      sound.volume = volume;
    },
    clock: () => ({
      position: sound.currentTime,
      duration: Number.isFinite(sound.duration) ? sound.duration : 0,
    }),
    destroy() {
      sound.onpause = null;
      sound.pause();
      sound.removeAttribute("src");
      sound.load();
      urls.forEach((url) => URL.revokeObjectURL(url));
    },
  };
}

type EmbedPlayer = {
  loadVideoById(input: { videoId: string; startSeconds: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(position: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getVideoData(): { video_id?: string };
  destroy(): void;
};
type EmbedOptions = {
  events: {
    onReady(event: { target: EmbedPlayer }): void;
    onStateChange(event: { data: number }): void;
    onError(event: { data: number; target: EmbedPlayer }): void;
    onAutoplayBlocked(): void;
  };
};
type EmbedApi = {
  Player: new (
    element: HTMLIFrameElement,
    options: EmbedOptions
  ) => EmbedPlayer;
};
const unavailableCodes = new Set([2, 5, 100, 101, 150]);
type YouTubeWindow = Window & {
  YT?: EmbedApi;
  onYouTubeIframeAPIReady?: () => void;
};
let apiRequest: Promise<EmbedApi> | undefined;

function loadYouTube() {
  const host = window as YouTubeWindow;
  if (host.YT?.Player) return Promise.resolve(host.YT);
  return (apiRequest ??= new Promise<EmbedApi>((resolve, reject) => {
    const script = document.createElement("script");
    const previous = host.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(fail, 12000);
    function restore() {
      window.clearTimeout(timeout);
      if (previous) host.onYouTubeIframeAPIReady = previous;
      else delete host.onYouTubeIframeAPIReady;
    }
    function fail() {
      restore();
      script.remove();
      apiRequest = undefined;
      reject(new Error("YouTube could not be reached."));
    }
    host.onYouTubeIframeAPIReady = () => {
      if (!host.YT?.Player) return;
      restore();
      resolve(host.YT);
      previous?.();
    };
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  }));
}

export function createYouTubeEngine(
  mount: () => HTMLElement | null,
  notify: Notify
): PlaybackEngine {
  let player: EmbedPlayer | undefined;
  let loading: Promise<EmbedPlayer> | undefined;
  let frame: HTMLIFrameElement | undefined;
  let stopLoading: (() => void) | undefined;
  let activeVideo = "";
  let generation = 0;
  let volume = 0.65;
  let disposed = false;

  function setVideoVolume() {
    player?.setVolume(volume * 100);
    if (volume === 0) player?.mute();
    else player?.unMute();
  }

  async function connect(videoId: string) {
    const api = await loadYouTube();
    const container = mount();
    if (!container || disposed) throw new Error("YouTube player was closed.");
    return new Promise<EmbedPlayer>((resolve, reject) => {
      const url = new URL("https://www.youtube-nocookie.com/embed/" + videoId);
      url.search = new URLSearchParams({
        enablejsapi: "1",
        origin: location.origin,
        controls: "0",
        playsinline: "1",
        rel: "0",
        disablekb: "1",
        autoplay: "0",
      }).toString();
      frame = document.createElement("iframe");
      frame.src = url.href;
      frame.title = "Music playback";
      frame.tabIndex = -1;
      frame.setAttribute("aria-hidden", "true");
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      container.append(frame);
      const timeout = window.setTimeout(() => stopLoading?.(), 12000);
      const instance = new api.Player(frame, {
        events: {
          onReady: ({ target }) => {
            window.clearTimeout(timeout);
            stopLoading = undefined;
            player = target;
            setVideoVolume();
            resolve(target);
          },
          onStateChange: ({ data }) => {
            if (!activeVideo) return;
            if (data === 1) notify({ state: "playing" });
            else if (data === 2) notify({ state: "paused" });
            else if (data === 3) notify({ state: "waiting" });
            else if (data === 0) notify({ state: "ended" });
          },
          onError: ({ data, target }) => {
            if (unavailableCodes.has(data)) {
              const unavailable =
                target.getVideoData().video_id || activeVideo || videoId;
              if (!player) {
                stopLoading?.();
                loading = undefined;
              }
              notify({ state: "unavailable", videoId: unavailable });
            } else {
              notify({ state: "blocked" });
            }
          },
          onAutoplayBlocked: () => notify({ state: "blocked" }),
        },
      });
      stopLoading = () => {
        window.clearTimeout(timeout);
        instance.destroy();
        frame?.remove();
        reject(new Error("YouTube did not finish loading."));
      };
    });
  }

  return {
    async play(source, position) {
      const request = ++generation;
      const videoId = source.track.videoId;
      let embed = player;
      if (!embed) {
        const pending = (loading ??= connect(videoId));
        try {
          embed = await pending;
        } catch (error) {
          if (loading === pending) loading = undefined;
          throw error;
        }
      }
      if (request !== generation || disposed || document.hidden) return;
      if (videoId === activeVideo) {
        if (Math.abs(embed.getCurrentTime() - position) > 0.5)
          embed.seekTo(position, true);
        embed.playVideo();
      } else {
        activeVideo = videoId;
        embed.loadVideoById({ videoId, startSeconds: position });
      }
    },
    pause() {
      generation++;
      player?.pauseVideo();
    },
    seek: (position) => player?.seekTo(position, true),
    setVolume(value) {
      volume = value;
      setVideoVolume();
    },
    clock: () => ({
      position: player?.getCurrentTime() || 0,
      duration: player?.getDuration() || 0,
    }),
    destroy() {
      disposed = true;
      stopLoading?.();
      player?.destroy();
      frame?.remove();
    },
  };
}
