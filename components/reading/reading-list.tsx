import { EvidenceMeter } from "@/components/ui/evidence-meter";
import {
  catalogWorldline,
  getPublishedMeterRecords,
  METER_RENDER_TIME,
} from "@/lib/meter-catalog";
import { getArchiveEntryBySlug } from "@/lib/archive";
import { getOperationBySlug } from "@/lib/operations";
import Link from "next/link";
import { AttractorFieldLinks } from "./attractor-field-links";
import {
  logLabel,
  observationTime,
  type ReadingPath,
  type ReadingRecord,
} from "./reading-format";
import styles from "./reading.module.css";

const readEntry = {
  "/archive": getArchiveEntryBySlug,
  "/operations": getOperationBySlug,
};

type ReadingListProps = {
  entries: ReadingRecord[];
  title: string;
  description?: string;
  emptyMessage: string;
  path?: ReadingPath;
};

export async function ReadingList({
  entries,
  title,
  description,
  emptyMessage,
  path,
}: ReadingListProps) {
  const entriesWithTime = await Promise.all(
    entries.map(async (entry) => ({
      ...entry,
      source: (await readEntry[entry.path](entry.slug))?.source,
    }))
  );

  const count = (await getPublishedMeterRecords()).length;

  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <header className={styles.listHeader}>
        <h1 className="page-heading">{title}</h1>
        {description && (
          <p className="text-body text-ink-dim mt-5 reading-measure leading-relaxed">
            {description}
          </p>
        )}
        <EvidenceMeter
          worldline={catalogWorldline(
            path ?? title,
            entries.map((entry) => entry.sha256)
          )}
          count={count}
          builtAt={METER_RENDER_TIME}
        />
      </header>

      <section className="mt-12 sm:mt-16" aria-labelledby="records">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="records"
            className="micro-label"
            data-spine={entries.length === 0 ? "Entries" : undefined}
          >
            Entries
          </h2>
          <span className="micro-label">
            {entries.length} {entries.length === 1 ? "record" : "records"}
          </span>
        </div>

        {entries.length === 0 ? (
          <p className={`${styles.list} text-ink-dim py-8`}>{emptyMessage}</p>
        ) : (
          <ul className={styles.list}>
            {entriesWithTime.map((entry) => {
              const id = `log-${entry.number}`;

              return (
                <li
                  key={`${entry.path}/${entry.slug}`}
                  id={path ? id : `${entry.path.slice(1)}-${id}`}
                  data-spine={entry.title}
                  className={styles.entry}
                >
                  <p className="micro-label">
                    {logLabel(entry.number)}
                    {entry.draft && (
                      <span className="block sm:mt-2">Draft</span>
                    )}
                  </p>

                  <div className="min-w-0">
                    <h3 className="text-section leading-tight font-semibold tracking-tight">
                      <Link
                        href={`${entry.path}/${encodeURIComponent(entry.slug)}`}
                        prefetch={false}
                        className="text-link cursor-target inline-flex min-h-11 items-center gap-3"
                      >
                        <span
                          className={
                            path === "/archive" ? "archive-title" : undefined
                          }
                          data-label={
                            path === "/archive" ? entry.title : undefined
                          }
                        >
                          {entry.title}
                        </span>
                        <span className="text-caption" aria-hidden="true">
                          ↗
                        </span>
                      </Link>
                    </h3>
                    <p className="text-body text-ink-dim mt-2 leading-relaxed reading-measure">
                      {entry.summary}
                    </p>

                    <div className={styles.recordMeta}>
                      {entry.event && <span>{entry.event}</span>}
                      <span>{entry.category}</span>
                      <time dateTime={entry.date}>{entry.date}</time>
                      {entry.source !== undefined && (
                        <span>{observationTime(entry.source)}</span>
                      )}
                    </div>
                    <AttractorFieldLinks tags={entry.tags} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
