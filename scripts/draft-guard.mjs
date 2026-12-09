import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { parseContentMatter } from "../lib/content-matter.mjs";

function stat(file) {
  try {
    return lstatSync(file);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

export function assertProductionDraftIsolation(root = process.cwd()) {
  const fail = (file) => {
    throw new Error(
      "Local draft would be exposed by the production build: " +
        path.relative(root, file)
    );
  };
  const local = path.join(root, "content", "_drafts");
  const localReal = stat(local) ? realpathSync(local) : local;
  const inside = (file) => {
    const relative = path.relative(localReal, file);
    return (
      relative === "" ||
      (!path.isAbsolute(relative) && !/^\.\.(?:[/\\]|$)/.test(relative))
    );
  };
  function scan(directory, check) {
    if (!stat(directory)) return;
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, item.name);
      if (item.isSymbolicLink()) {
        if (inside(realpathSync(file))) fail(file);
        continue;
      }
      if (item.isDirectory()) scan(file, check);
      else check(file);
    }
  }
  const publicDrafts = path.join(root, "public", "_drafts");
  const maybePublic = stat(publicDrafts);
  if (maybePublic) {
    if (!maybePublic.isDirectory()) fail(publicDrafts);
    scan(publicDrafts, fail);
  }
  scan(path.join(root, "public"), () => {});
  for (const collection of ["archive", "operations", "gadgets"]) {
    scan(path.join(root, "content", collection), (file) => {
      if (!/\.mdx?$/i.test(file)) return;
      const raw = readFileSync(file, "utf8");
      if (!/\]\(\s*<?\/(?:_drafts|draft-media)\//.test(raw)) return;
      if (!parseContentMatter(raw).data.draft) fail(file);
    });
  }
}
