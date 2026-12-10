import { cache } from "react";
import { getAllNotes } from "./notes";
import { getAttractorFields } from "./attractor-fields";
import type { CatalogueEntry } from "./catalogue";

export const getNoteIndex = cache(
  async (includeDrafts = false): Promise<CatalogueEntry[]> => {
    const items = (await getAllNotes()).filter(
      ({ draft }) => includeDrafts || !draft
    );
    return items.map(
      ({ slug, title, summary, date, tags, draft, kind, take }, offset) => ({
        slug,
        title,
        summary,
        date,
        number: items.length - offset,
        tags: getAttractorFields(tags),
        draft: Boolean(draft),
        kind: kind ?? "note",
        ...(take && {
          subject: take.subject,
          verdict: take.verdict,
          stance: take.stance,
          ...(take.released && { released: take.released }),
        }),
      })
    );
  }
);
