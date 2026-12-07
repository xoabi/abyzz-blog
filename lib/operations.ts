import { createHash } from "node:crypto";
import matter from "gray-matter";
import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

export type OperationFrontmatter = {
  id?: string;
  revision?: string;
  revisions?: string[];
  title: string;
  event: string;
  date: string;
  category: string;
  summary: string;
  difficulty?: string;
  tags?: string[];
  draft?: boolean;
};

export type Operation = OperationFrontmatter & {
  slug: string;
  sha256: string;
};

const operationsDirectory = path.join(process.cwd(), "content", "operations");

export async function getOperationSlugs(): Promise<string[]> {
  try {
    const files = await fs.readdir(operationsDirectory);

    return files
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => file.replace(/\.mdx$/, ""));
  } catch {
    return [];
  }
}

export const getOperationBySlug = cache(
  async (
    slug: string
  ): Promise<{
    frontmatter: OperationFrontmatter;
    source: string;
    sha256: string;
  } | null> => {
    if (!slug || slug === "." || slug === ".." || /[/\\\0]/.test(slug)) {
      return null;
    }

    try {
      const filePath = path.join(operationsDirectory, `${slug}.mdx`);

      const raw = await fs.readFile(filePath, "utf8");
      const { data, content } = matter(raw);

      if (process.env.NODE_ENV === "production" && data.draft) return null;

      return {
        frontmatter: data as OperationFrontmatter,
        source: content,
        sha256: createHash("sha256").update(raw, "utf8").digest("hex"),
      };
    } catch {
      return null;
    }
  }
);

export const getAllOperations = cache(async (): Promise<Operation[]> => {
  const slugs = await getOperationSlugs();

  const operations = await Promise.all(
    slugs.map(async (slug) => {
      const operation = await getOperationBySlug(slug);

      if (!operation) {
        return null;
      }

      return {
        slug,
        ...operation.frontmatter,
        sha256: operation.sha256,
      };
    })
  );

  return operations
    .filter((operation): operation is Operation => operation !== null)
    .filter(
      (operation) => process.env.NODE_ENV !== "production" || !operation.draft
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
});
