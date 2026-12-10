import { cache } from "react";
import { getAllExperiments } from "./experiments";
import { getAttractorFields } from "./attractor-fields";

export type ExperimentIndexEntry = {
  slug: string;
  title: string;
  summary: string;
  number: number;
  date: string;
  draft: boolean;
  field: string;
  ctf: string;
  vulnerability: string;
  objective: string;
  difficulty: string;
  challengeNumber?: number;
  tags: { name: string; slug: string }[];
};

const slugify = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const getExperimentIndex = cache(
  async (includeDrafts = false): Promise<ExperimentIndexEntry[]> => {
    const entries = await getAllExperiments();
    const visible = includeDrafts
      ? entries
      : entries.filter(({ draft }) => !draft);
    return visible.map((entry, index) => ({
      slug: entry.slug,
      title: entry.title,
      summary: entry.summary,
      number: visible.length - index,
      date: entry.date,
      draft: Boolean(entry.draft),
      field: slugify(entry.field ?? entry.category ?? "misc") || "misc",
      ctf: entry.ctf ?? "",
      vulnerability: entry.vulnerability ?? "",
      objective: entry.objective ?? "",
      difficulty: entry.difficulty ?? "",
      ...(entry.challengeNumber !== undefined && {
        challengeNumber: entry.challengeNumber,
      }),
      tags: getAttractorFields(entry.tags),
    }));
  }
);
