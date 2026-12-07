import { createHash } from "node:crypto";
import matter from "gray-matter";
import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

export type ArchiveFrontmatter = {
  id?: string;
  revision?: string;
  revisions?: string[];
  title: string;
  date: string;
  category: string;
  summary: string;
  tags?: string[];
  draft?: boolean;
};

export type ArchiveEntry = ArchiveFrontmatter & {
  slug: string;
  sha256: string;
};

const archiveDirectory = path.join(process.cwd(), "content", "archive");

export async function getArchiveSlugs(): Promise<string[]> {
  try {
    const files = await fs.readdir(archiveDirectory);

    return files
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => file.replace(/\.mdx$/, ""));
  } catch {
    return [];
  }
}

export const getArchiveEntryBySlug = cache(
  async (
    slug: string
  ): Promise<{
    frontmatter: ArchiveFrontmatter;
    source: string;
    sha256: string;
  } | null> => {
    if (!slug || slug === "." || slug === ".." || /[/\\\0]/.test(slug)) {
      return null;
    }

    try {
      const filePath = path.join(archiveDirectory, `${slug}.mdx`);

      const raw = await fs.readFile(filePath, "utf8");
      const { data, content } = matter(raw);

      if (process.env.NODE_ENV === "production" && data.draft) return null;

      return {
        frontmatter: data as ArchiveFrontmatter,
        source: content,
        sha256: createHash("sha256").update(raw, "utf8").digest("hex"),
      };
    } catch {
      return null;
    }
  }
);

export const getAllArchiveEntries = cache(async (): Promise<ArchiveEntry[]> => {
  const slugs = await getArchiveSlugs();

  const entries = await Promise.all(
    slugs.map(async (slug) => {
      const entry = await getArchiveEntryBySlug(slug);

      if (!entry) return null;

      return {
        slug,
        ...entry.frontmatter,
        sha256: entry.sha256,
      };
    })
  );

  return entries
    .filter((entry): entry is ArchiveEntry => entry !== null)
    .filter((entry) => process.env.NODE_ENV !== "production" || !entry.draft)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
});
