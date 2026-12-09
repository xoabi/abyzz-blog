import { readFile, readdir, realpath, stat } from "node:fs/promises";
import path from "node:path";

export const pathKey = (value) => value.normalize("NFC").toLowerCase();
export const slash = (value) => value.replaceAll("\\", "/");

export function below(root, file) {
  const relative = path.relative(root, file);
  return (
    !path.isAbsolute(relative) &&
    relative !== ".." &&
    !relative.startsWith(".." + path.sep)
  );
}

export async function walkFiles(root, skip = () => false) {
  const files = [];
  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (skip(entry.name)) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(file);
      if (entry.isFile()) files.push(file);
    }
  }
  await walk(root);
  return files.sort();
}

export async function findVault(directory) {
  let candidate = await realpath(directory);
  for (;;) {
    const obsidian = await stat(path.join(candidate, ".obsidian")).catch(
      (error) => {
        if (error.code !== "ENOENT") throw error;
      }
    );
    if (obsidian?.isDirectory()) return candidate;
    const parent = path.dirname(candidate);
    if (parent === candidate)
      throw new Error("No .obsidian directory above " + directory);
    candidate = parent;
  }
}

export async function readVaultSettings(vault) {
  try {
    const filename = path.join(vault, ".obsidian", "app.json");
    if (!below(vault, await realpath(filename)))
      throw new Error("Obsidian settings point outside the vault.");
    const settings = JSON.parse(await readFile(filename, "utf8"));
    if (!settings || Array.isArray(settings) || typeof settings !== "object")
      throw new Error("Obsidian app.json must contain an object.");
    return settings;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return {};
  }
}

export function localTarget(value, markdown = false) {
  const plain = value.trim().replace(/^<|>$/g, "");
  const target = plain.split(/[?#]/, 1)[0];
  try {
    const decoded = slash(markdown ? decodeURIComponent(target) : target);
    return !/^(?:\/\/|[a-z][a-z\d+.-]*:)/i.test(decoded) &&
      !/[\0\r\n]/.test(decoded)
      ? decoded
      : "";
  } catch {
    return "";
  }
}

function add(index, key, file) {
  const normalized = pathKey(key);
  const bucket = index.get(normalized) ?? [];
  bucket.push(file);
  index.set(normalized, bucket);
}

export async function attachmentResolver(vault, settings) {
  const byPath = new Map();
  const byName = new Map();
  const inventory = await walkFiles(
    vault,
    (name) => name.startsWith(".") || /^bsides(?:$|[\s_-])/i.test(name)
  );
  for (const file of inventory) {
    if (/\.md$/i.test(file)) continue;
    add(byPath, slash(path.relative(vault, file)), file);
    add(byName, path.basename(file), file);
  }
  const config =
    typeof settings.attachmentFolderPath === "string"
      ? slash(settings.attachmentFolderPath)
      : "";
  return (note, target, markdown) => {
    const decoded = localTarget(target, markdown);
    if (!decoded) return { status: "missing", files: [] };
    const folder = path.posix.dirname(slash(path.relative(vault, note)));
    const relative = path.posix.normalize(path.posix.join(folder, decoded));
    const rootRelative = path.posix.normalize(decoded.replace(/^\/+/, ""));
    const exact = decoded.startsWith("/")
      ? [rootRelative]
      : markdown ||
          decoded.startsWith(".") ||
          settings.newLinkFormat === "relative"
        ? [relative, rootRelative]
        : [rootRelative, relative];
    const configured =
      config === "/"
        ? ""
        : config.startsWith("./")
          ? path.posix.join(folder, config)
          : config;
    const candidates = [
      ...exact,
      path.posix.join(configured, path.posix.basename(decoded)),
    ];
    let files = [];
    for (const candidate of new Set(candidates)) {
      files = byPath.get(pathKey(candidate)) ?? [];
      if (files.length) break;
    }
    if (!files.length)
      files = byName.get(pathKey(path.posix.basename(decoded))) ?? [];
    return {
      status:
        files.length === 1 ? "found" : files.length ? "ambiguous" : "missing",
      files,
    };
  };
}
