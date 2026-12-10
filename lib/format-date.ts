export const DATE_SEPARATOR = "/";

const isoDate = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?:$|T)/;

export function formatDate(iso: string): string {
  const parts = isoDate.exec(iso);
  return parts ? [parts[3], parts[2], parts[1]].join(DATE_SEPARATOR) : "";
}

export function formatMonthYear(iso: string): string {
  const parts = isoDate.exec(iso) ?? /^(\d{4})-(0[1-9]|1[0-2])$/.exec(iso);
  return parts ? [parts[2], parts[1]].join(DATE_SEPARATOR) : "";
}
