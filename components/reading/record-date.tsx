import { formatDate, formatMonthYear } from "@/lib/format-date";

export function RecordDate({
  iso,
  draft = false,
}: {
  iso: string;
  draft?: boolean | undefined;
}) {
  const label = iso.length === 7 ? formatMonthYear(iso) : formatDate(iso);
  if (!label) return draft ? <span className="record-date">DRAFT</span> : null;
  return (
    <span className="record-date">
      {draft && "DRAFT · "}
      <time dateTime={iso}>{label}</time>
    </span>
  );
}
