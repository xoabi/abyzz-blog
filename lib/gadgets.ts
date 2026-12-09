import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { cache } from "react";

type GadgetFields = {
  id: string;
  title: string;
  summary: string;
  repo: string;
  started: string;
  finished?: string;
  status: string;
  stack: string[];
  highlights: string[];
  draft: boolean;
};

const folder = path.join(process.cwd(), "content", "gadgets");

function parseFields(
  data: Record<string, unknown>,
  file: string
): GadgetFields {
  const fail = (key: string) => new Error(`Invalid gadget ${file}: ${key}`);
  const string = (key: string) => {
    const value = data[key];
    if (typeof value !== "string" || !value.trim()) throw fail(key);
    return value.trim();
  };
  const array = (key: string) => {
    const values = data[key];
    if (
      !Array.isArray(values) ||
      values.some((value) => typeof value !== "string" || !value.trim())
    )
      throw fail(key);
    return values as string[];
  };
  const date = (key: string) => {
    const value = data[key];
    const iso =
      value instanceof Date ? value.toISOString().slice(0, 10) : string(key);
    if (
      !/^\d{4}-\d{2}(?:-\d{2})?$/.test(iso) ||
      !Number.isFinite(Date.parse(iso))
    )
      throw fail(key);
    return iso;
  };
  const repo = string("repo");
  if (
    !URL.canParse(repo) ||
    new URL(repo).origin !== "https://github.com" ||
    !/^\/[^/]+\/[^/]+\/?$/.test(new URL(repo).pathname)
  )
    throw fail("repo");
  const id = string("id");
  if (!/^G-\d{2,}$/.test(id)) throw fail("id");
  const started = date("started");
  const finished = data.finished === undefined ? undefined : date("finished");
  if (finished && Date.parse(finished) < Date.parse(started))
    throw fail("finished");
  if (typeof data.draft !== "boolean") throw fail("draft");
  return {
    id,
    title: string("title"),
    summary: string("summary"),
    repo,
    started,
    ...(finished ? { finished } : {}),
    status: string("status"),
    stack: array("stack"),
    highlights: array("highlights"),
    draft: data.draft,
  };
}

const readCollection = cache(async () => {
  const files = (await readdir(folder)).filter((file) =>
    /^[a-z0-9]+(?:-[a-z0-9]+)*\.mdx$/.test(file)
  );
  const entries = await Promise.all(
    files.map(async (file) => {
      const raw = await readFile(path.join(folder, file), "utf8");
      const { data, content: source } = matter(raw);
      const frontmatter = parseFields(data, file);
      if (!frontmatter.draft && /\[TODO:/i.test(raw))
        throw new Error(`Published gadget ${file} contains a TODO`);
      return {
        slug: file.slice(0, -4),
        frontmatter,
        source,
        sha256: createHash("sha256").update(raw).digest("hex"),
      };
    })
  );
  const ids = entries.map(({ frontmatter }) => frontmatter.id);
  if (new Set(ids).size !== ids.length) throw new Error("Duplicate gadget IDs");
  return entries.sort((a, b) =>
    a.frontmatter.id.localeCompare(b.frontmatter.id, "en", { numeric: true })
  );
});

export const getGadgets = cache(async () =>
  (await readCollection()).filter(
    ({ frontmatter }) =>
      process.env.NODE_ENV !== "production" || !frontmatter.draft
  )
);

export const getGadget = cache(async (slug: string) =>
  (await getGadgets()).find((entry) => entry.slug === slug)
);
