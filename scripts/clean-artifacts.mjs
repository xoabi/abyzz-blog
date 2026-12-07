import { lstatSync, realpathSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { browserArtifactRoot } from "./artifact-paths.mjs";

const dryRun = process.argv.includes("--dry-run");
const repo = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const temp = realpathSync(tmpdir());

const legacyReports = [
  "baseline",
  "bonx",
  "candidate",
  "final",
  "lighthouse",
  "meter-redesign",
  "release",
  "svg-meter",
  "bonx-font-probe.png",
  "phase4-perf-segmented.json",
  "phase4-segmented-trace.json",
  "review-1280.png",
  "review-390.png",
];
const repoArtifacts = [
  ".next",
  "test-results",
  "playwright-report",
  "docs/reference/diffs",
  "tsconfig.tsbuildinfo",
  ...legacyReports.map((entry) => ".dist/phase8/" + entry),
];
const wslCopies = [
  "abyzz-zoom-a-build",
  "abyzz-zoom-a-dev",
  "abyzz-zoom-b-build",
  "abyzz-zoom-b-demo",
  "abyzz-zoom-b-dev",
  "abyzz-zoom-b-empty",
  "abyzz-zoom-b-head",
  "abyzz-zoom-b-prod",
];
const windowsCopies = [
  "abyzz-handoff-2dc157d350124fdaa5b3029f4a1510b6",
  "abyzz-sakuga-cli",
  "abyzz-sakuga-upstream",
  "blog-theme-browser",
];

function removeWhitelisted(root, paths) {
  for (const entry of paths) {
    let target = root;
    try {
      for (const segment of entry.split("/")) {
        if (!segment || segment === "." || segment === "..")
          throw new Error("Invalid cleanup path: " + entry);
        const parent = target;
        target = join(parent, segment);
        const stat = lstatSync(target);
        if (stat.isSymbolicLink() || dirname(realpathSync(target)) !== parent)
          throw new Error("Skipping linked path " + target);
      }
      if (!dryRun) rmSync(target, { recursive: true, maxRetries: 2 });
      console.log(dryRun ? "Would remove" : "Removed", target);
    } catch (error) {
      if (error.code === "ENOENT") continue;
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}

removeWhitelisted(repo, repoArtifacts);
removeWhitelisted(temp, [
  basename(browserArtifactRoot()),
  ...(process.platform === "win32" ? windowsCopies : []),
]);
if (process.platform === "linux")
  removeWhitelisted(realpathSync("/tmp"), wslCopies);
