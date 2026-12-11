export const READING_SETTINGS_KEY = "abyzz:reading";

export const READING_DEFAULTS = {
  size: 100,
  leading: 1.55,
  tracking: 0,
  paragraphGap: 1,
  width: "Standard" as "Narrow" | "Standard" | "Wide",
  field: "Alpha" as "Alpha" | "Beta",
  bold: false,
  reduced: false,
  background: true,
  cursor: false,
  sound: false,
};

export type ReadingSettings = typeof READING_DEFAULTS;

function inRange(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

export function parseReadingSettings(
  raw: string,
  fallback = READING_DEFAULTS
): ReadingSettings {
  try {
    const value = JSON.parse(raw) as Partial<ReadingSettings> | null;
    if (!value || typeof value !== "object") return fallback;
    return {
      size: Math.round(inRange(value.size, 85, 140, fallback.size) / 5) * 5,
      leading: inRange(value.leading, 1.35, 1.9, fallback.leading),
      tracking: inRange(value.tracking, -0.01, 0.06, fallback.tracking),
      paragraphGap: inRange(value.paragraphGap, 0.65, 2, fallback.paragraphGap),
      width:
        value.width === "Narrow" ||
        value.width === "Wide" ||
        value.width === "Standard"
          ? value.width
          : fallback.width,
      field:
        value.field === "Beta" || value.field === "Alpha"
          ? value.field
          : fallback.field,
      bold: typeof value.bold === "boolean" ? value.bold : fallback.bold,
      reduced:
        typeof value.reduced === "boolean" ? value.reduced : fallback.reduced,
      background:
        typeof value.background === "boolean"
          ? value.background
          : fallback.background,
      cursor:
        typeof value.cursor === "boolean" ? value.cursor : fallback.cursor,
      sound: typeof value.sound === "boolean" ? value.sound : fallback.sound,
    };
  } catch {
    return fallback;
  }
}
