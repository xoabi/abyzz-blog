"use client";

import { useState, useSyncExternalStore } from "react";
import type { ExperimentIndexEntry } from "@/lib/experiment-index";
import { BeltIndex } from "./belt-index";
import { RecordDate } from "./record-date";

const filterEvent = "abyzz:experiment-filters";
const batchSize = 30;
type Filter = "ctf" | "field" | "tag" | "q";

function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener(filterEvent, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(filterEvent, notify);
  };
}

const currentSearch = () => window.location.search;
const serverSearch = () => "";

export function ExperimentFilters({
  entries,
}: {
  entries: ExperimentIndexEntry[];
}) {
  const query = useSyncExternalStore(subscribe, currentSearch, serverSearch);
  const params = new URLSearchParams(query);
  const q = params.get("q") ?? "";
  const [page, setPage] = useState({ query, size: batchSize });
  const limit = page.query === query ? page.size : batchSize;
  const options = {
    ctf: [...new Set(entries.map(({ ctf }) => ctf).filter(Boolean))].sort(),
    field: [...new Set(entries.map(({ field }) => field))].sort(),
    tag: [
      ...new Map(
        entries.flatMap(({ tags }) =>
          tags.map(({ slug, name }) => [slug, name] as const)
        )
      ),
    ].sort((a, b) => a[1].localeCompare(b[1])),
  };
  const change = (filter: Filter, value: string) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(filter, value);
    else url.searchParams.delete(filter);
    if (filter === "q") window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    window.dispatchEvent(new Event(filterEvent));
  };
  const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = entries.filter((entry) => {
    if (params.get("ctf") && params.get("ctf") !== entry.ctf) return false;
    if (params.get("field") && params.get("field") !== entry.field)
      return false;
    const tag = params.get("tag");
    if (tag && !entry.tags.some(({ slug }) => slug === tag)) return false;
    const text = [
      entry.title,
      entry.summary,
      ...entry.tags.map(({ name }) => name),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const filters = [
    {
      key: "ctf",
      label: "CTF",
      values: options.ctf.map((name) => [name, name] as const),
    },
    {
      key: "field",
      label: "Field",
      values: options.field.map((name) => [name, name] as const),
    },
    { key: "tag", label: "Tag", values: options.tag },
  ] as const;
  return (
    <>
      <section className="experiment-filters" aria-label="Filter experiments">
        <label htmlFor="experiment-search">Search experiments</label>
        <input
          id="experiment-search"
          type="search"
          className="scoop"
          value={q}
          maxLength={120}
          onChange={(event) => change("q", event.currentTarget.value)}
        />
        {filters.map(
          ({ key, label, values }) =>
            values.length > 0 && (
              <fieldset key={key}>
                <legend>{label}</legend>
                <div className="filter-chips">
                  {[["", "All"], ...values].map(([value, name]) => (
                    <button
                      key={value}
                      type="button"
                      className="filter-chip scoop"
                      aria-pressed={(params.get(key) ?? "") === value}
                      onClick={() => change(key, value ?? "")}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </fieldset>
            )
        )}
        <p role="status">
          {matches.length} {matches.length === 1 ? "result" : "results"}
        </p>
      </section>
      <BeltIndex
        empty={query ? "No entries match." : "No entries logged yet."}
        items={matches.slice(0, limit).map((entry) => ({
          id: "log-" + entry.number,
          title: entry.title,
          summary: entry.summary,
          href: "/experiments/" + encodeURIComponent(entry.slug),
          meta: (
            <>
              EX-{String(entry.number).padStart(3, "0")} ·{" "}
              <RecordDate iso={entry.date} draft={entry.draft} />
              {entry.ctf && " · " + entry.ctf} · {entry.field}
            </>
          ),
        }))}
      />
      {matches.length > limit && (
        <button
          type="button"
          className="filter-chip scoop"
          onClick={() => setPage({ query, size: limit + batchSize })}
        >
          Show more
        </button>
      )}
    </>
  );
}
