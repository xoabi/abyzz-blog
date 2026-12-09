import { createHash } from "node:crypto";
import { parseContentMatter } from "./content-matter.mjs";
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
  field?: string;
  ctf?: string;
  points?: number | string;
  status?: string;
  challenge?: string;
  tags?: string[];
  draft?: boolean;
};

export type Operation = OperationFrontmatter & {
  slug: string;
  sha256: string;
};

const operationsDirectory = path.join(process.cwd(), "content", "operations");
const localOperationsDirectory = path.join(
  process.cwd(),
  "content",
  "_drafts",
  "operations"
);

async function getOperationSlugs(directory: string): Promise<string[]> {
  try {
    const files = await fs.readdir(directory);

    return [
      ...new Set(
        files
          .filter((file) => /\.mdx?$/.test(file))
          .map((file) => file.replace(/\.mdx?$/, ""))
      ),
    ];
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
    format: "md" | "mdx";
  } | null> => {
    if (!slug || slug === "." || slug === ".." || /[/\\\0]/.test(slug)) {
      return null;
    }

    try {
      let format: "md" | "mdx" = "mdx";
      let local = false;
      let raw: string;
      try {
        raw = await fs.readFile(
          path.join(operationsDirectory, `${slug}.mdx`),
          "utf8"
        );
      } catch (error) {
        if (
          !(
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code === "ENOENT"
          )
        )
          throw error;
        format = "md";
        const filename = slug + ".md";
        try {
          raw = await fs.readFile(
            path.join(operationsDirectory, filename),
            "utf8"
          );
        } catch (error) {
          if (
            process.env.NODE_ENV !== "development" ||
            !error ||
            typeof error !== "object" ||
            !("code" in error) ||
            error.code !== "ENOENT"
          )
            throw error;
          raw = await fs.readFile(
            path.join(localOperationsDirectory, filename),
            "utf8"
          );
          local = true;
        }
      }
      const { data, content } = parseContentMatter(raw);
      const frontmatter = (
        local ? { ...data, draft: true } : data
      ) as OperationFrontmatter;

      if (
        ("metadataOnly" in data && data.metadataOnly) ||
        (process.env.NODE_ENV === "production" && frontmatter.draft)
      )
        return null;

      return {
        frontmatter,
        source: content,
        sha256: createHash("sha256").update(raw, "utf8").digest("hex"),
        format,
      };
    } catch {
      return null;
    }
  }
);

export const getAllOperations = cache(async (): Promise<Operation[]> => {
  const primary = await getOperationSlugs(operationsDirectory);
  const local =
    process.env.NODE_ENV === "development"
      ? await getOperationSlugs(localOperationsDirectory)
      : [];
  const slugs = [...new Set([...primary, ...local])];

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
