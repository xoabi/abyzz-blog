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
  for (const directory of ["app", "components", "lib"]) {
    scan(path.join(root, directory), (file) => {
      if (!/\.[cm]?[jt]sx?$/.test(file)) return;
      const source = readFileSync(file, "utf8");
      const imports = source.matchAll(
        /(?:\bfrom\s+|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)(['"])([^'"\r\n]+)\1/g
      );
      for (const [, , specifier] of imports) {
        const target = specifier.startsWith("@/")
          ? path.resolve(root, specifier.slice(2))
          : path.resolve(path.dirname(file), specifier);
        if (inside(target)) fail(file);
      }
    });
  }
  for (const collection of ["notes", "experiments", "gadgets"]) {
    scan(path.join(root, "content", collection), (file) => {
      if (!/\.mdx?$/i.test(file) || /^obsidian-.*\.md$/i.test(path.basename(file))) return;
      const raw = readFileSync(file, "utf8");
      if (!/\]\(\s*<?\/(?:_drafts|draft-media)\//.test(raw)) return;
      if (!parseContentMatter(raw).data.draft) fail(file);
    });
  }
}
