export const FLAG_SHAPE = /\b[A-Za-z0-9_]{2,24}\{[^}\r\n]{4,}\}/;

export function flagValues(source: string, explicit?: unknown): string[] {
  const matches = Array.from(
    source.matchAll(
      /(?:^|\s)(?:\*\*|__)?flag\s*:(?:\*\*|__)?[ \t]*([^\r\n]+)/gim
    ),
    ([, value = ""]) =>
      value.split(
        /\s+(?:\*\*|__)?(?:category|field|vulnerability|objective|difficulty|points)\s*:/i
      )[0]
  );
  const values =
    typeof explicit === "string" ? [...matches, explicit] : matches;
  return [
    ...new Set(
      values
        .map(
          (value) =>
            value?.trim().replace(/^[\x60"'*_]+|[\x60"'*_]+$/g, "") ?? ""
        )
        .filter(Boolean)
    ),
  ].sort((a, b) => b.length - a.length);
}

export function scrubFlags(
  value: string,
  literals: readonly string[] = []
): string {
  const generic = new RegExp(FLAG_SHAPE.source, "g");
  const replacement = "[flag removed]";
  const patterns = literals
    .filter(Boolean)
    .map((literal) => literal.replace(/[.*+?^\${}()|[\]\\]/g, "\\$&"));
  // Match literal values before replacing shaped flags, so an alias cannot match the placeholder text.
  return (
    patterns.length
      ? value.replace(new RegExp(patterns.join("|"), "gi"), replacement)
      : value
  ).replace(generic, replacement);
}

export function flagSafeMetadata<T extends object>(
  metadata: T,
  source: string
): T {
  const explicit = Object.entries(metadata).find(
    ([key]) => key.toLowerCase() === "flag"
  )?.[1];
  const literal = flagValues(source, explicit);
  function project(value: unknown): unknown {
    if (typeof value === "string") return scrubFlags(value, literal);
    if (Array.isArray(value)) return value.map(project);
    if (value && typeof value === "object" && !(value instanceof Date)) {
      return Object.fromEntries(
        Object.entries(value)
          .filter(
            ([key]) => key.toLowerCase() !== "flag" && !FLAG_SHAPE.test(key)
          )
          .map(([key, field]) => [key, project(field)])
      );
    }
    return value;
  }
  return project(metadata) as T;
}
