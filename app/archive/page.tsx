import { getAllArchiveEntries } from "@/lib/archive";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import { ReadingList } from "@/components/reading/reading-list";
import { numberReadingEntries } from "@/components/reading/reading-format";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: sitePages.archive.label,
  description:
    "Technical notes, research, references, and things learned by .abyzz.",
  path: sitePages.archive.href,
});

export default async function ArchivePage(): Promise<ReactNode> {
  const entries = await getAllArchiveEntries();

  return (
    <ReadingList
      entries={numberReadingEntries(entries, sitePages.archive.href)}
      title={sitePages.archive.label}
      description="Technical notes, research, and references worth keeping."
      emptyMessage="No published notes yet."
      path={sitePages.archive.href}
    />
  );
}
