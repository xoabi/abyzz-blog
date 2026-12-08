import Link from "next/link";
import type { ReactNode } from "react";

type BeltItem = { href?: string; id?: string; title: string; meta: ReactNode };

export function BeltIndex({
  items,
  heading = "Index of entries",
  trailing,
  empty = "No entries logged yet.",
}: {
  items: BeltItem[];
  heading?: string;
  trailing?: ReactNode;
  empty?: string;
}) {
  return (
    <section className="entry-index">
      <header className="caps">
        <h2>{heading}</h2>
        {trailing}
      </header>
      {items.length ? (
        <ol>
          {items.map(({ href, id, title, meta }, index) => {
            const row = (
              <>
                <span className="pulley index-number" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <strong>{title}</strong>
                <span className="leader" aria-hidden="true" />
                <span className="entry-meta">{meta}</span>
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
          })}
        </ol>
      ) : (
        <p className="reading-measure">{empty}</p>
      )}
    </section>
  );
}
