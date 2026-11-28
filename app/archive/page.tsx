import { getAllArchiveEntries } from "@/lib/archive";
import { createMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import { ReadingList } from "@/components/reading/reading-list";
import { numberReadingEntries } from "@/components/reading/reading-format";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: "Lab Notes",
  description:
    "Technical notes, research, references, and things learned by .abyzz.",
  path: "/archive",
});

export default async function ArchivePage(): Promise<ReactNode> {
  const entries = await getAllArchiveEntries();

  return (
    <ReadingList
      entries={numberReadingEntries(entries, "/archive")}
      title="Lab Notes"
      description="Technical notes, research, and references worth keeping."
      emptyMessage="No published notes yet."
      path="/archive"
    />
  );
}
