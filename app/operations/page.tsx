import { getAllOperations } from "@/lib/operations";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import { ReadingList } from "@/components/reading/reading-list";
import { numberReadingEntries } from "@/components/reading/reading-format";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: sitePages.operations.label,
  description:
    "Selected CTF writeups, security challenges, investigations, and technical breakdowns by .abyzz.",
  path: sitePages.operations.href,
});

export default async function OperationsPage(): Promise<ReactNode> {
  const operations = await getAllOperations();

  return (
    <ReadingList
      entries={numberReadingEntries(operations, sitePages.operations.href)}
      title={sitePages.operations.label}
      description="Challenge writeups, investigations, and technical breakdowns."
      emptyMessage="No published writeups yet."
      path={sitePages.operations.href}
    />
  );
}
