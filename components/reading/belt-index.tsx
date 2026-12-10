import Link from "next/link";
import type { ReactNode } from "react";

// The Next.js exporter serves navigation payloads separately from HTML.
const pagesExport = process.env.NEXT_PUBLIC_PAGES_EXPORT === "1";

type BeltItem = {
  href?: string;
  prefetch?: boolean;
  id?: string;
  title: string;
  meta: ReactNode;
  ordinal?: string;
  summary?: string;
  action?: ReactNode;
};

export function BeltIndex({
  items,
  heading = "Index of entries",
  trailing,
  className,
  rowVersion,
  empty = "No entries logged yet.",
}: {
  items: BeltItem[];
  heading?: string | null;
  trailing?: ReactNode;
  className?: string;
  rowVersion?: number;
  empty?: string;
}) {
  return (
    <section className={className ? "entry-index " + className : "entry-index"}>
      {(heading || trailing) && (
        <header className="caps">
          {heading && <h2>{heading}</h2>}
          {trailing}
        </header>
      )}
      {items.length ? (
        <ol key={rowVersion} data-shuffled={Boolean(rowVersion) || undefined}>
          {items.map(
            (
              {
                href,
                prefetch,
                id,
                title,
                meta,
                ordinal,
                summary,
                action,
              },
              index
            ) => {
              const row = (
                <>
                  <span className="pulley index-number" aria-hidden="true">
                    {ordinal ?? String(index + 1).padStart(2, "0")}
                  </span>
                  {summary ? (
                    <span className="belt-label">
                      <strong>{title}</strong>
                      <span>{summary}</span>
                    </span>
                  ) : (
                    <strong>{title}</strong>
                  )}
                  <span className="leader" aria-hidden="true" />
                  <span className="entry-meta">{meta}</span>
                  {action}
                </>
              );
              return (
                <li key={href ?? title} id={id}>
                  {href ? (
                    <Link
                      href={href}
                      prefetch={pagesExport ? false : (prefetch ?? true)}
                      scroll={false}
                    >
                      {row}
                    </Link>
                  ) : (
                    <div className="belt-static">{row}</div>
                  )}
                </li>
              );
            }
          )}
        </ol>
      ) : (
        <p className="reading-measure">{empty}</p>
      )}
    </section>
  );
}
