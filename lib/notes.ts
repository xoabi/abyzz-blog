import { createHash } from "node:crypto";
import { parseContentMatter } from "./content-matter.mjs";
import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { FLAG_SHAPE, flagSafeMetadata, flagValues } from "./flags.ts";

export type NoteFrontmatter = {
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

export type NoteEntry = NoteFrontmatter & {
  slug: string;
  sha256: string;
};

const notesDirectory = path.join(process.cwd(), "content", "notes");

async function getNoteSlugs(): Promise<string[]> {
  try {
    const files = await fs.readdir(notesDirectory);

    return files
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => file.replace(/\.mdx$/, ""));
  } catch {
    return [];
  }
}

export const getNoteBySlug = cache(
  async (
    slug: string
  ): Promise<{
    frontmatter: NoteFrontmatter;
    source: string;
    sha256: string;
  } | null> => {
    if (
      !slug ||
      slug === "." ||
      slug === ".." ||
      /[/\\\0]/.test(slug) ||
      FLAG_SHAPE.test(slug)
    ) {
      return null;
    }

    try {
      const filePath = path.join(notesDirectory, `${slug}.mdx`);

      const raw = await fs.readFile(filePath, "utf8");
      const { data, content } = parseContentMatter(raw);

      if (
        process.env.NODE_ENV === "production" &&
        "draft" in data &&
        data.draft
      )
        return null;
      const literal = flagValues(
        content,
        "flag" in data ? data.flag : undefined
      );
      if (literal.some((value) => value.toLowerCase() === slug.toLowerCase()))
        return null;

      return {
        frontmatter: flagSafeMetadata(data, content) as NoteFrontmatter,
        source: content,
        sha256: createHash("sha256").update(raw, "utf8").digest("hex"),
      };
    } catch {
      return null;
    }
  }
);

export const getAllNotes = cache(async (): Promise<NoteEntry[]> => {
  const slugs = await getNoteSlugs();

  const entries = await Promise.all(
    slugs.map(async (slug) => {
      const entry = await getNoteBySlug(slug);

      if (!entry) return null;

      return {
        slug,
        ...entry.frontmatter,
        sha256: entry.sha256,
      };
    })
  );

  return entries
    .filter((entry): entry is NoteEntry => entry !== null)
    .filter((entry) => process.env.NODE_ENV !== "production" || !entry.draft)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
});
