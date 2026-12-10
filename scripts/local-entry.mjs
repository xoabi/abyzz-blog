import { constants } from "node:fs";
import {
  copyFile,
  lstat,
  mkdir,
  readFile,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { parseContentMatter } from "../lib/content-matter.mjs";
import { redactCredentials } from "./entry-credentials.mjs";
import { inspectMarkdown } from "./obsidian-markdown.mjs";
import { formatDate } from "../lib/format-date.ts";

async function regularFile(filename) {
  try {
    return (await lstat(filename)).isFile();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return false;
  }
}

function rewriteMedia(body, slug, from, to) {
  const prefix = from + "/" + slug + "/";
  const files = new Set();
  let output = body;
  for (const node of inspectMarkdown(body).markdownLinks.reverse()) {
    if (!node.url.startsWith(from + "/")) continue;
    const file = node.url.slice(prefix.length);
    if (
      !node.url.startsWith(prefix) ||
      !/^[a-f\d]{16}\.(?:png|webp|txt|csv|pdf|json|zip)$/.test(file)
    )
      throw new Error("Invalid local media link in " + slug);
    files.add(file);
    const { start, end } = node.position;
    const original = output.slice(start.offset, end.offset);
    const at = original.lastIndexOf(node.url);
    if (at < 0) throw new Error("Unable to rewrite a media link in " + slug);
    output =
      output.slice(0, start.offset + at) +
      to +
      "/" +
      slug +
      "/" +
      file +
      output.slice(start.offset + at + node.url.length);
  }
  return { output, files: [...files] };
}

export async function moveLocalEntry({
  root,
  slug,
  publish,
  now = new Date(),
}) {
  if (!/^[a-z\d][a-z\d-]{0,127}$/.test(slug ?? ""))
    throw new Error("Supply one valid entry slug.");
  const draft = path.join(
    root,
    "content",
    "_drafts",
    "experiments",
    slug + ".md"
  );
  const entry = path.join(root, "content", "experiments", slug + ".md");
  const localAssets = path.join(root, "content", "_drafts", "assets", slug);
  const publishedAssets = path.join(root, "public", "entries", slug);
  const [source, target] = publish ? [draft, entry] : [entry, draft];
  const [fromAssets, toAssets] = publish
    ? [localAssets, publishedAssets]
    : [publishedAssets, localAssets];
  if (!(await regularFile(source)))
    throw new Error("Entry not found: " + path.relative(root, source));
  const raw = await readFile(source, "utf8");
  const { data, content } = parseContentMatter(raw);
  if (publish) {
    const { findings } = redactCredentials(raw);
    if (findings.length)
      throw new Error(
        "Unredacted credentials: " +
          findings.map(({ line, type }) => type + " at line " + line).join(", ")
      );
    if (data.metadataOnly || /^(?:active|ongoing)$/i.test(String(data.status)))
      throw new Error(
        "Review the complete draft and wait for the event to end before publishing."
      );
  }
  const { output, files } = rewriteMedia(
    content,
    slug,
    publish ? "/_drafts" : "/entries",
    publish ? "/entries" : "/_drafts"
  );
  for (const file of files) {
    if (!(await regularFile(path.join(fromAssets, file))))
      throw new Error("Attachment missing: " + file);
  }
  if (publish && (await regularFile(entry.slice(0, -3) + ".mdx")))
    throw new Error("An MDX entry already uses this slug.");
  const { published: ignored, importHash, ...frontmatter } = data;
  void ignored;
  void importHash;
  const next = {
    ...frontmatter,
    draft: !publish,
    edited: true,
    ...(publish && { published: now.toISOString().slice(0, 10) }),
  };
  const added = [];
  try {
    await mkdir(path.dirname(target), { recursive: true });
    if (files.length) await mkdir(toAssets, { recursive: true });
    for (const file of files) {
      const destination = path.join(toAssets, file);
      await copyFile(
        path.join(fromAssets, file),
        destination,
        constants.COPYFILE_EXCL
      );
      added.push(destination);
    }
    await writeFile(target, matter.stringify(output, next), { flag: "wx" });
    added.push(target);
    await unlink(source);
  } catch (error) {
    await Promise.allSettled(added.map((file) => unlink(file)));
    throw error;
  }
  for (const file of files) await unlink(path.join(fromAssets, file));
  return [entry, ...files.map((file) => path.join(publishedAssets, file))].map(
    (file) => path.relative(root, file).replaceAll(path.sep, "/")
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const [action, slug, ...extra] = process.argv.slice(2);
    if (extra.length || !["publish", "unpublish"].includes(action))
      throw new Error(
        "Use npm run publish:entry or npm run unpublish:entry with one slug."
      );
    const publish = action === "publish";
    const paths = await moveLocalEntry({ root: process.cwd(), slug, publish });
    console.log(
      publish
        ? "Prepared the entry for review on " + formatDate(new Date().toISOString()) + "."
        : "Moved the entry back to local drafts."
    );
    console.log("git status --short -- " + paths.join(" "));
    console.log((publish ? "git add -- " : "git add -u -- ") + paths.join(" "));
    console.log("git diff --cached -- " + paths.join(" "));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
