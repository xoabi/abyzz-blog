import { getAllOperations, getOperationBySlug } from "@/lib/operations";
import { createMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import { ReadingList } from "@/components/reading/reading-list";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: "Experiments",
  description:
    "Selected CTF writeups, security challenges, investigations, and technical breakdowns by .abyzz.",
  path: "/operations",
});

export default async function OperationsPage(): Promise<ReactNode> {
  const operations = await getAllOperations();

  return (
    <ReadingList
      entries={operations}
      title="Experiments"
      description="Challenge writeups, investigations, and technical breakdowns."
      emptyMessage="No published writeups yet."
      path="/operations"
      readEntry={getOperationBySlug}
    />
  );
}
