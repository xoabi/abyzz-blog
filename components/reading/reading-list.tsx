import Link from "next/link";
import { logLabel, observationTime } from "./reading-format";
import styles from "./reading.module.css";

type ReadingEntry = {
  slug: string;
  title: string;
  summary: string;
  date: string;
  category: string;
  event?: string;
  tags?: string[];
  draft?: boolean;
};

type ReadingListProps = {
  entries: ReadingEntry[];
  title: string;
  description: string;
  emptyMessage: string;
  path: "/archive" | "/operations";
  readEntry: (slug: string) => Promise<{ source: string } | null>;
};

export async function ReadingList({
  entries,
  title,
  description,
  emptyMessage,
  path,
  readEntry,
}: ReadingListProps) {
  const entriesWithTime = await Promise.all(
    entries.map(async (entry) => ({
      ...entry,
      source: (await readEntry(entry.slug))?.source,
    }))
  );

  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <header>
        <h1 className="page-heading">{title}</h1>
        <p className="text-body text-ink-dim mt-5 max-w-prose leading-relaxed">
          {description}
        </p>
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
            {entriesWithTime.map((entry, index) => {
              const number = entries.length - index;

              return (
                <li
                  key={entry.slug}
                  id={`log-${number}`}
                  data-spine={entry.title}
                  className={styles.entry}
                >
                  <p className="micro-label">
                    {logLabel(number)}
                    {entry.draft && (
                      <span className="block sm:mt-2">Draft</span>
                    )}
                  </p>

                  <div className="min-w-0">
                    <h3 className="text-section leading-tight font-semibold tracking-tight">
                      <Link
                        href={`${path}/${encodeURIComponent(entry.slug)}`}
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
                    <p className="text-body text-ink-dim mt-2 leading-relaxed">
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
                    {entry.tags && entry.tags.length > 0 && (
                      <ul className={styles.tags} aria-label="Attractor fields">
                        {entry.tags.map((tag, tagIndex) => (
                          <li key={`${tag}-${tagIndex}`}>{tag}</li>
                        ))}
                      </ul>
                    )}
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
