"use client";

import { useState } from "react";
import { BeltIndex } from "./belt-index";
import { RecordDate } from "./record-date";
import { StubLink } from "@/components/ui/stub-link";
import { shuffledWriteups, type HomeWriteup } from "@/lib/home-ledgers";

export function HomeExperiments({
  pool,
  initial,
}: {
  pool: HomeWriteup[];
  initial: string[];
}) {
  const [selection, setSelection] = useState<{
    items: HomeWriteup[];
    version: number;
  } | null>(null);
  const items =
    selection?.items ??
    initial.flatMap((slug) => pool.find((item) => item.slug === slug) ?? []);
  const version = selection?.version ?? 0;
  function shuffle() {
    const random = Math.random();
    setSelection((current) => ({
      items: shuffledWriteups(pool, current?.items ?? items, random),
      version: (current?.version ?? 0) + 1,
    }));
  }

  return (
    <>
      <BeltIndex
        heading="From the experiments"
        className="home-ledger home-experiments"
        rowVersion={version}
        trailing={
          <div className="home-ledger-actions">
            {pool.length > 3 && (
              <button
                type="button"
                className="editorial-key scoop"
                onClick={shuffle}
              >
                Shuffle
              </button>
            )}
            <StubLink href="/experiments" secondary>
              All experiments
            </StubLink>
          </div>
        }
        items={items.map((entry) => ({
          href: "/experiments/" + encodeURIComponent(entry.slug),
          prefetch: false,
          title: entry.title,
          summary: entry.vulnerability,
          meta: (
            <>
              <span className="home-row-chips">
                <span className="take-mark scoop">{entry.event}</span>
                <span className="take-mark scoop">{entry.field}</span>
              </span>
              <RecordDate iso={entry.date} draft={Boolean(entry.draft)} />
            </>
          ),
        }))}
      />
      {pool.length > 3 && (
        <p role="status" className="sr-only">
          {version > 0 && (
            <span key={version}>Showing {items.length} different writeups</span>
          )}
        </p>
      )}
    </>
  );
}
