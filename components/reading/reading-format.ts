import type { ArchiveEntry } from "@/lib/archive";

export type ReadingPath = "/archive" | "/operations";

type ReadingEntry = ArchiveEntry & { event?: string };

export type ReadingRecord = ReadingEntry & {
  path: ReadingPath;
  number: number;
};

export function numberReadingEntries(
  entries: ReadingEntry[],
  path: ReadingPath
): ReadingRecord[] {
  return entries.map((entry, index) => ({
    ...entry,
    path,
    number: entries.length - index,
  }));
}

export function logLabel(number: number): string {
  return `Log ${String(number).padStart(3, "0")}`;
}

export function observationTime(source: string): string {
  const words = source
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
  const minutes = Math.max(1, Math.ceil(words.length / 220));

  return `Observation time: ${minutes} min`;
}
