import manifest from "@/content/music.json";

export type PlayerTrack = {
  title: string;
  artist: string;
  file: string;
  licence: string;
};

type MusicTrack = PlayerTrack & {
  source: string;
  attribution: string;
};

const licences = new Set([
  "CC0-1.0",
  "CC-BY-1.0",
  "CC-BY-2.0",
  "CC-BY-2.5",
  "CC-BY-3.0",
  "CC-BY-4.0",
]);

function isMusicTrack(value: unknown): value is MusicTrack {
  if (!value || typeof value !== "object") return false;
  const track = value as Partial<MusicTrack>;
  return (
    typeof track.title === "string" &&
    Boolean(track.title.trim()) &&
    typeof track.artist === "string" &&
    Boolean(track.artist.trim()) &&
    typeof track.file === "string" &&
    /^\/audio\/[\w.-]+\.mp3$/i.test(track.file) &&
    typeof track.licence === "string" &&
    licences.has(track.licence) &&
    typeof track.source === "string" &&
    /^https?:\/\/[^\s]+$/i.test(track.source) &&
    typeof track.attribution === "string" &&
    Boolean(track.attribution.trim())
  );
}

export const musicTracks = (manifest as unknown[]).filter(isMusicTrack);
