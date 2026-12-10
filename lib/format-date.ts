export const DATE_SEPARATOR = "/";

const isoDate = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?:$|T)/;

export function normalizeIsoDate(value: unknown): string {
  if (value instanceof Date && Number.isFinite(value.getTime()))
    return value.toISOString().slice(0, 10);
  if (typeof value !== "string") return "";
  const parts = isoDate.exec(value);
  if (!parts) return "";
  const year = Number(parts[1]);
  const month = Number(parts[2]);
  const day = Number(parts[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= (days[month - 1] ?? 0) ? value.slice(0, 10) : "";
}

export function formatDate(iso: string): string {
  const parts = isoDate.exec(normalizeIsoDate(iso));
  return parts ? [parts[3], parts[2], parts[1]].join(DATE_SEPARATOR) : "";
}

export function formatMonthYear(iso: string): string {
  const parts =
    isoDate.exec(normalizeIsoDate(iso)) ??
    /^(\d{4})-(0[1-9]|1[0-2])$/.exec(iso);
  return parts ? [parts[2], parts[1]].join(DATE_SEPARATOR) : "";
}
