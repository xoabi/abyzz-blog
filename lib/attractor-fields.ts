export type AttractorField = { name: string; slug: string };

export function getAttractorFields(tags: unknown): AttractorField[] {
  if (!Array.isArray(tags)) return [];

  const fields = new Map<string, AttractorField>();
  for (const tag of tags) {
    if (typeof tag !== "string") continue;
    const name = tag.normalize("NFC").trim().replace(/\s+/g, " ");
    if (!name) continue;

    // Keep punctuation distinguishable without putting path separators in URLs.
    const slug = name.toLowerCase().replace(/[^a-z0-9-]/gu, (character) => {
      return `~${character.codePointAt(0)!.toString(16)}~`;
    });
    if (!fields.has(slug)) fields.set(slug, { name, slug });
  }

  return [...fields.values()];
}

export function attractorFieldHref(slug: string): string {
  return `/tags/${slug}`;
}
