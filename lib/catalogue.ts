import { scrubFlags } from "./flags.ts";

export type CatalogueEntry = {
  slug: string;
  title: string;
  summary: string;
  number: number;
  date: string;
  draft: boolean;
  tags: { name: string; slug: string }[];
  field?: string;
  ctf?: string;
  vulnerability?: string;
  objective?: string;
  difficulty?: string;
  challengeNumber?: number;
  kind?: "note" | "take";
  subject?: string;
  verdict?: string;
  released?: string;
  stance?: "alpha" | "beta" | "mixed";
};

export const facets = ["event", "field", "tag", "difficulty", "kind"] as const;
export type Facet = (typeof facets)[number];

export function catalogueLabelId(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function facetValues(entry: CatalogueEntry, facet: Facet): string[] {
  switch (facet) {
    case "tag":
      return entry.tags.map(({ slug }) => slug);
    case "event":
      return entry.ctf ? [entry.ctf] : [];
    case "kind":
      return [entry.kind ?? "note"];
    default:
      return entry[facet] ? [entry[facet]] : [];
  }
}

export function filterCatalogue(
  entries: CatalogueEntry[],
  params: URLSearchParams,
  omit?: Facet
) {
  const words = scrubFlags(params.get("q") ?? "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return entries.filter((entry) => {
    if (
      facets.some((facet) => {
        const value =
          params.get(facet) ?? (facet === "event" ? params.get("ctf") : null);
        return (
          facet !== omit && value && !facetValues(entry, facet).includes(value)
        );
      })
    )
      return false;
    const searchable = [
      entry.title,
      entry.vulnerability,
      entry.objective,
      entry.subject,
      entry.verdict,
      ...entry.tags.map(({ name }) => name),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => searchable.includes(word));
  });
}

export function compareChallenges(a: CatalogueEntry, b: CatalogueEntry) {
  return (
    (a.field ?? "").localeCompare(b.field ?? "") ||
    (a.challengeNumber ?? Infinity) - (b.challengeNumber ?? Infinity) ||
    a.title.localeCompare(b.title, undefined, { numeric: true })
  );
}
