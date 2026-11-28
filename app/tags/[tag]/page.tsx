import {
  numberReadingEntries,
  type ReadingRecord,
} from "@/components/reading/reading-format";
import { ReadingList } from "@/components/reading/reading-list";
import { getAllArchiveEntries } from "@/lib/archive";
import {
  attractorFieldHref,
  getAttractorFields,
  type AttractorField,
} from "@/lib/attractor-fields";
import { createMetadata } from "@/lib/metadata";
import { getAllOperations } from "@/lib/operations";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

type TagPageProps = { params: Promise<{ tag: string }> };
type FieldRecords = AttractorField & { entries: ReadingRecord[] };

const getFieldRecords = cache(async () => {
  const [archive, operations] = await Promise.all([
    getAllArchiveEntries(),
    getAllOperations(),
  ]);
  const entries = [
    ...numberReadingEntries(archive, "/archive"),
    ...numberReadingEntries(operations, "/operations"),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const fields = new Map<string, FieldRecords>();
  for (const entry of entries) {
    for (const field of getAttractorFields(entry.tags)) {
      const existing = fields.get(field.slug);
      if (existing) existing.entries.push(entry);
      else fields.set(field.slug, { ...field, entries: [entry] });
    }
  }
  return fields;
});

export const dynamicParams = false;

export async function generateStaticParams() {
  return Array.from((await getFieldRecords()).keys(), (tag) => ({ tag }));
}

export async function generateMetadata({
  params,
}: TagPageProps): Promise<Metadata> {
  const { tag } = await params;
  const field = (await getFieldRecords()).get(tag);
  if (!field) notFound();

  return createMetadata({
    title: `Attractor field: ${field.name}`,
    description: `Lab notes and experiments tagged ${field.name}.`,
    path: attractorFieldHref(field.slug),
    noIndex: field.entries.every((entry) => entry.draft),
  });
}

export default async function TagPage({ params }: TagPageProps) {
  const { tag } = await params;
  const field = (await getFieldRecords()).get(tag);
  if (!field) notFound();

  return (
    <ReadingList
      entries={field.entries}
      title={`Attractor field: ${field.name}`}
      emptyMessage="No matching entries."
    />
  );
}
