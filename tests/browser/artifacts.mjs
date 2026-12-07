import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmSync,
} from "node:fs";
import { writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { browserArtifactRoot } from "../../scripts/artifact-paths.mjs";

const maxFiles = 20;
const maxImageWidth = 1920;

function globalTeardown(root, run, exitCode) {
  try {
    const files = readdirSync(run, { withFileTypes: true }).filter((file) =>
      file.isFile()
    );
    if (exitCode && files.length) {
      const prefix = Date.now() + "-" + basename(run) + "-";
      for (const file of files) {
        renameSync(join(run, file.name), join(root, prefix + file.name));
      }
      // Runs have separate work directories. Only completed failure files
      // count toward the cap, so parallel suites can tear down independently.
      const retained = readdirSync(root, { withFileTypes: true })
        .filter((file) => file.isFile() && /^\d{13}-run-/.test(file.name))
        .map((file) => file.name)
        .sort()
        .reverse();
      for (const file of retained.slice(maxFiles)) {
        rmSync(join(root, file), { force: true });
      }
      console.error("Browser failure artifacts:", root);
    }
  } finally {
    rmSync(run, { recursive: true, force: true });
  }
}

export function browserArtifacts(suite) {
  if (!/^[a-z0-9-]+$/.test(suite))
    throw new Error("Invalid browser suite name");
  const root = browserArtifactRoot();
  mkdirSync(root, { recursive: true });
  if (!lstatSync(root).isDirectory()) {
    throw new Error("Browser artifact root must be a regular directory");
  }
  const run = mkdtempSync(join(root, "run-" + suite + "-"));
  // These suites run directly under Node and close Chromium in their own finally blocks.
  process.once("exit", (code) => globalTeardown(root, run, code));
  return run;
}

export async function writeArtifactPng(page, target, dataUrl) {
  const bytes = Buffer.from(dataUrl.split(",", 2)[1], "base64");
  if (bytes.readUInt32BE(16) <= maxImageWidth) {
    await writeFile(target, bytes);
    return;
  }
  const scaled = await page.evaluate(
    async ({ dataUrl, width }) => {
      const image = new Image();
      image.src = dataUrl;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = Math.round((width / image.width) * image.height);
      canvas.getContext("2d").drawImage(image, 0, 0, width, canvas.height);
      return canvas.toDataURL();
    },
    { dataUrl, width: maxImageWidth }
  );
  await writeFile(target, Buffer.from(scaled.split(",", 2)[1], "base64"));
}
