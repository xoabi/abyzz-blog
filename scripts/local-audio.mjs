import { existsSync, lstatSync, readdirSync } from "node:fs";

export const localAudioDirectory = "public/audio/local";

export function deploymentEnvironment() {
  return (
    Object.hasOwn(process.env, "CI") || Object.hasOwn(process.env, "VERCEL")
  );
}

function containsFile(path) {
  if (!existsSync(path)) return false;
  if (!lstatSync(path).isDirectory()) return true;
  return readdirSync(path).some((name) => containsFile(path + "/" + name));
}

export function assertNoDeploymentAudio() {
  if (deploymentEnvironment() && containsFile(localAudioDirectory)) {
    throw new Error(
      "Remove public/audio/local before building on CI or Vercel. The recordings are local only."
    );
  }
}
