import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { deploymentEnvironment, localAudioDirectory } from "./local-audio.mjs";

if (deploymentEnvironment())
  throw new Error("Audio sync runs on a local machine only.");

const files = {
  "the-kid-laroi-i-wish": "The Kid LAROI - I WISH.mp3",
  "onefour-distant-strangers":
    "ONEFOUR - Distant Strangers feat. The Kid LAROI & Imogen Heap.mp3",
  "the-kid-laroi-bleed": "The Kid LAROI - BLEED.mp3",
  "yonezu-utada-jane-doe":
    "米津玄師, 宇多田ヒカル Kenshi Yonezu, Hikaru Utada - JANE DOE.mp3",
  "hacking-to-the-gate": "Hacking to the Gate.mp3",
  "gate-of-steiner-elite": "GATE OF STEINER -Main theme- (ELITE).mp3",
  logical: "Logical.mp3",
  ringtone: "ringtone.mp3",
  farewell: "Farewell.mp3",
};

await mkdir(localAudioDirectory, { recursive: true });
for (const [slug, filename] of Object.entries(files)) {
  try {
    await copyFile(
      join("docs/reference", filename),
      join(localAudioDirectory, slug + ".mp3")
    );
    console.log("Synced " + slug);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    console.warn("Missing source: " + filename);
  }
}
