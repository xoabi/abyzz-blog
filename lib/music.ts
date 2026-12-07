import manifest from "@/content/music.json";

export type MusicField = "Alpha" | "Beta";

export type PlayerTrack = {
  field: Lowercase<MusicField>;
  title: string;
  artist: string;
  videoId: string;
};

export const musicTracks = manifest.filter(
  (track): track is PlayerTrack =>
    (track.field === "alpha" || track.field === "beta") &&
    /^[A-Za-z0-9_-]{11}$/.test(track.videoId)
);
