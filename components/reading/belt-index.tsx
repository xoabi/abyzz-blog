import Link from "next/link";
import type { ReactNode } from "react";

type BeltItem = {
  href?: string;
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
  empty = "No entries logged yet.",
}: {
  items: BeltItem[];
  heading?: string | null;
  trailing?: ReactNode;
  empty?: string;
}) {
  return (
    <section className="entry-index">
      {(heading || trailing) && (
        <header className="caps">
          {heading && <h2>{heading}</h2>}
          {trailing}
        </header>
      )}
      {items.length ? (
        <ol>
          {items.map(
            ({ href, id, title, meta, ordinal, summary, action }, index) => {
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
                    <Link href={href} prefetch scroll={false}>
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
