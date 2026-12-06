import { statSync } from "node:fs";
import manifest from "@/content/music.json";
import {
  deploymentEnvironment,
  localAudioDirectory,
} from "../scripts/local-audio.mjs";

export type MusicField = "Alpha" | "Beta";

export type PlayerTrack = {
  title: string;
  artist: string;
  field: MusicField;
  slug: string;
};

export function availableMusicTracks(): PlayerTrack[] {
  if (deploymentEnvironment()) return [];
  return manifest.filter(
    (track): track is PlayerTrack =>
      (track.field === "Alpha" || track.field === "Beta") &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(track.slug) &&
      Boolean(
        statSync(localAudioDirectory + "/" + track.slug + ".mp3", {
          throwIfNoEntry: false,
        })?.isFile()
      )
  );
}
