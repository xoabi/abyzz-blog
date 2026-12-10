import { getAllNotes } from "@/lib/notes";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import { ReadingList } from "@/components/reading/reading-list";
import { numberReadingEntries } from "@/components/reading/reading-format";
import type { ReactNode } from "react";
import { Catalogue } from "@/components/reading/catalogue";
import { getAttractorFields } from "@/lib/attractor-fields";

export const metadata: Metadata = createMetadata({
  title: sitePages.notes.label,
  description:
    "Technical notes, research, references, and things learned by .abyzz.",
  path: sitePages.notes.href,
});

export default async function NotesPage(): Promise<ReactNode> {
  const entries = await getAllNotes();
  const index = entries.map(
    ({ slug, title, summary, date, tags, draft }, offset) => ({
      slug,
      title,
      summary,
      date,
      number: entries.length - offset,
      tags: getAttractorFields(tags),
      draft: Boolean(draft),
    })
  );

  return (
    <ReadingList
      entries={numberReadingEntries(entries, sitePages.notes.href)}
      title={sitePages.notes.label}
      description="Technical notes, research, and references worth keeping."
      path={sitePages.notes.href}
      index={<Catalogue entries={index} mode="notes" />}
    />
  );
}
