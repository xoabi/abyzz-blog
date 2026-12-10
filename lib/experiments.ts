import { createHash } from "node:crypto";
import { parseContentMatter } from "./content-matter.mjs";
import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { draftDirectory } from "./draft-directory.ts";
import { FLAG_SHAPE, flagSafeMetadata, flagValues } from "./flags.ts";
import { writeupField, writeupSummary } from "./writeup-fields.ts";
import { normalizeIsoDate } from "./format-date.ts";

export type ExperimentFrontmatter = {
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
  challengeNumber?: number;
  track?: string;
  vulnerability?: string;
  objective?: string;
  tags?: string[];
  draft?: boolean;
};

export type Experiment = ExperimentFrontmatter & {
  slug: string;
  sha256: string;
};

const experimentsDirectory = path.join(process.cwd(), "content", "experiments");
const localExperimentsDirectory = () =>
  path.join(draftDirectory(), "experiments");

async function getExperimentSlugs(directory: string): Promise<string[]> {
  try {
    const files = await fs.readdir(directory);

    return [
      ...new Set(
        files
          .filter(
            (file) => /\.mdx?$/.test(file) && !/^obsidian-.*\.md$/.test(file)
          )
          .map((file) => file.replace(/\.mdx?$/, ""))
      ),
    ];
  } catch {
    return [];
  }
}

export const getExperimentBySlug = cache(
  async (
    slug: string
  ): Promise<{
    frontmatter: ExperimentFrontmatter;
    source: string;
    sha256: string;
    format: "md" | "mdx";
  } | null> => {
    if (
      !slug ||
      slug === "." ||
      slug === ".." ||
      /[/\\\0]/.test(slug) ||
      slug.startsWith("obsidian-") ||
      FLAG_SHAPE.test(slug)
    ) {
      return null;
    }

    try {
      let format: "md" | "mdx" = "mdx";
      let local = false;
      let raw: string;
      try {
        raw = await fs.readFile(
          path.join(experimentsDirectory, `${slug}.mdx`),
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
            path.join(experimentsDirectory, filename),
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
            path.join(localExperimentsDirectory(), filename),
            "utf8"
          );
          local = true;
        }
      }
      const { data, content } = parseContentMatter(raw);
      const literal = flagValues(
        content,
        "flag" in data ? data.flag : undefined
      );
      if (literal.some((value) => value.toLowerCase() === slug.toLowerCase()))
        return null;
      const frontmatter = flagSafeMetadata(
        local ? { ...data, draft: true } : data,
        content
      ) as ExperimentFrontmatter;

      if (
        ("metadataOnly" in data && data.metadataOnly) ||
        (process.env.NODE_ENV === "production" && frontmatter.draft)
      )
        return null;
      const field =
        writeupField(frontmatter.field ?? frontmatter.category ?? "") || "misc";
      frontmatter.field = field;
      const date = normalizeIsoDate(frontmatter.date);
      if (!date) return null;
      frontmatter.date = date;
      frontmatter.summary = writeupSummary({ ...frontmatter, field }, literal);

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

export const getAllExperiments = cache(async (): Promise<Experiment[]> => {
  const primary = await getExperimentSlugs(experimentsDirectory);
  const local =
    process.env.NODE_ENV === "development"
      ? await getExperimentSlugs(localExperimentsDirectory())
      : [];
  const slugs = [...new Set([...primary, ...local])];

  const operations = await Promise.all(
    slugs.map(async (slug) => {
      const operation = await getExperimentBySlug(slug);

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
    .filter((operation): operation is Experiment => operation !== null)
    .filter(
      (operation) => process.env.NODE_ENV !== "production" || !operation.draft
    )
    .sort((a, b) => b.date.localeCompare(a.date));
});
