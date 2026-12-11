"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { BeltIndex } from "./belt-index";
import { RecordDate } from "./record-date";
import { StanceStamp } from "./stance-stamp";
import type { CatalogueEntry, Facet } from "@/lib/catalogue";
import {
  catalogueLabelId,
  compareChallenges,
  facets,
  facetValues,
  filterCatalogue,
} from "@/lib/catalogue";
import { scrubFlags } from "@/lib/flags";

const filterEvent = "abyzz:catalogue-filters";
const batchSize = 30;
const label: Record<Facet, string> = {
  event: "Event",
  field: "Field",
  tag: "Tags",
  difficulty: "Difficulty",
  kind: "Entry type",
};
const kindNames = { note: "Notes", take: "Takes" } as const;

function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener(filterEvent, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(filterEvent, notify);
  };
}

const browserQuery = () => window.location.search;
const serverQuery = () => "";

export function Catalogue({
  entries,
  mode,
}: {
  entries: CatalogueEntry[];
  mode: "experiments" | "notes";
}) {
  const query = useSyncExternalStore(subscribe, browserQuery, serverQuery);
  const params = new URLSearchParams(query);
  const q = scrubFlags(params.get("q") ?? "");
  const [page, setPage] = useState({ query, size: batchSize });
  const [tagsOpen, setTagsOpen] = useState(false);
  const limit = page.query === query ? page.size : batchSize;
  const isExperiments = mode === "experiments";
  const filters: Facet[] = isExperiments
    ? ["event", "field", "tag", "difficulty"]
    : ["kind", "tag"];
  const selected = (facet: Facet) =>
    params.get(facet) ?? (facet === "event" ? params.get("ctf") : null) ?? "";
  const active = q.trim() || filters.some((facet) => Boolean(selected(facet)));
  const matches = filterCatalogue(entries, params);

  function change(key?: "q" | Facet, value = "") {
    const url = new URL(window.location.href);
    if (!key)
      for (const item of ["q", "ctf", ...facets]) url.searchParams.delete(item);
    else {
      if (key === "event") url.searchParams.delete("ctf");
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (key === "q") window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    window.dispatchEvent(new Event(filterEvent));
  }

  const tags = new Map(
    entries.flatMap(({ tags }) => tags.map(({ slug, name }) => [slug, name]))
  );
  const options = filters.map((facet) => {
    const candidates = filterCatalogue(entries, params, facet);
    const counts = new Map<string, number>();
    for (const entry of candidates) {
      for (const value of new Set(facetValues(entry, facet))) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
    }
    const sorted = [...counts].sort(
      ([a, ac], [b, bc]) =>
        (facet === "tag" ? bc - ac : 0) || a.localeCompare(b)
    );
    const values: [string, number][] =
      facet === "kind"
        ? (["note", "take"] as const).map((value) => [
            value,
            counts.get(value) ?? 0,
          ])
        : sorted;
    return { facet, values, total: candidates.length };
  });
  const tagOptions = options.find(({ facet }) => facet === "tag");
  const activeTag = selected("tag");

  function caption(facet: Facet, value: string) {
    if (facet === "tag") return tags.get(value) ?? value;
    if (facet === "kind") return kindNames[value as keyof typeof kindNames];
    return value;
  }

  function chip(facet: Facet, value: string, count: number) {
    return (
      <button
        key={value}
        type="button"
        className="filter-chip scoop"
        title={value ? caption(facet, value) : undefined}
        aria-pressed={selected(facet) === value}
        onClick={() => change(facet, value)}
      >
        <span className="filter-label">
          {value ? caption(facet, value) : "All"}
        </span>{" "}
        <span className="filter-count">({count})</span>
      </button>
    );
  }

  const eventGroups = new Map<string, CatalogueEntry[]>();
  for (const entry of matches) {
    const group = entry.ctf ?? "";
    const bucket = eventGroups.get(group) ?? [];
    bucket.push(entry);
    eventGroups.set(group, bucket);
  }
  const events = [...eventGroups]
    .filter(([name]) => name)
    .sort(([a], [b]) => a.localeCompare(b));
  function rows(records: CatalogueEntry[], sort = false): ReactNode {
    const ordered = sort ? [...records].sort(compareChallenges) : records;
    return (
      <>
        <BeltIndex
          heading={null}
          className="catalogue-index"
          items={ordered.slice(0, limit).map((entry) => ({
            id: "log-" + entry.number,
            title:
              entry.kind === "take"
                ? entry.subject || entry.title
                : entry.title,
            summary:
              entry.kind === "take"
                ? entry.verdict || entry.summary
                : entry.summary,
            href: "/" + mode + "/" + encodeURIComponent(entry.slug),
            meta: (
              <>
                {entry.kind === "take" && (
                  <>
                    <span className="take-mark scoop">Take</span>{" "}
                    {entry.stance && <StanceStamp stance={entry.stance} />}{" "}
                  </>
                )}
                {entry.field && <>{entry.field} · </>}
                {entry.difficulty && <>{entry.difficulty} · </>}
                <RecordDate iso={entry.date} draft={entry.draft} />
              </>
            ),
          }))}
        />
        {ordered.length > limit && (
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

  if (!entries.length)
    return <p className="catalogue-empty reading-measure">No entries yet.</p>;

  return (
    <>
      <section
        className="experiment-filters"
        aria-label={isExperiments ? "Filter experiments" : "Filter Lab Notes"}
      >
        <div className="catalogue-toolbar">
          <label className="sr-only" htmlFor="catalogue-query">
            {isExperiments ? "Search experiments" : "Search Lab Notes"}
          </label>
          <input
            id="catalogue-query"
            type="search"
            className="scoop"
            placeholder="Search"
            value={q}
            maxLength={120}
            onChange={(event) =>
              change("q", scrubFlags(event.currentTarget.value))
            }
          />
          {options.map(({ facet, values, total }) => {
            if (facet === "tag" || (!values.length && !selected(facet)))
              return null;
            if (facet === "field" || facet === "difficulty") {
              const value = selected(facet);
              return (
                <select
                  key={facet}
                  className="catalogue-select filter-chip scoop"
                  aria-label={label[facet]}
                  value={value}
                  onChange={(event) => change(facet, event.currentTarget.value)}
                >
                  <option value="">
                    {label[facet]} ({total})
                  </option>
                  {value && !values.some(([item]) => item === value) && (
                    <option value={value}>{caption(facet, value)} (0)</option>
                  )}
                  {values.map(([item, count]) => (
                    <option key={item} value={item}>
                      {caption(facet, item)} ({count})
                    </option>
                  ))}
                </select>
              );
            }
            return (
              <fieldset key={facet} className="catalogue-choices">
                <legend className="sr-only">{label[facet]}</legend>
                <div className="filter-chips">
                  {chip(facet, "", total)}
                  {values.map(([value, count]) => chip(facet, value, count))}
                </div>
              </fieldset>
            );
          })}
          {tagOptions && (tagOptions.values.length > 0 || activeTag) && (
            <button
              type="button"
              className="filter-chip catalogue-tag-toggle scoop"
              aria-expanded={tagsOpen}
              aria-controls="catalogue-tag-options"
              aria-label={activeTag ? "Tags (1 active)" : "Tags"}
              data-active={Boolean(activeTag)}
              onClick={() => setTagsOpen(!tagsOpen)}
            >
              Tags{activeTag && " (1)"}
            </button>
          )}
        </div>
        {tagOptions && (tagOptions.values.length > 0 || activeTag) && (
          <fieldset
            id="catalogue-tag-options"
            className="catalogue-tags"
            hidden={!tagsOpen}
          >
            <legend className="sr-only">Tags</legend>
            <div className="filter-chips">
              {chip("tag", "", tagOptions.total)}
              {activeTag &&
                !tagOptions.values.some(([value]) => value === activeTag) &&
                chip("tag", activeTag, 0)}
              {tagOptions.values
                .slice(0, 10)
                .map(([value, count]) => chip("tag", value, count))}
            </div>
            {tagOptions.values.length > 10 && (
              <details className="catalogue-disclosure">
                <summary className="filter-chip scoop">More tags</summary>
                <div className="filter-chips">
                  {tagOptions.values
                    .slice(10)
                    .map(([value, count]) => chip("tag", value, count))}
                </div>
              </details>
            )}
          </fieldset>
        )}
        {Boolean(active) && (
          <div className="catalogue-feedback">
            <button
              type="button"
              className="filter-chip scoop catalogue-clear"
              onClick={() => change()}
            >
              Clear filters
            </button>
            <p role="status">
              {matches.length} of {entries.length}{" "}
              {isExperiments ? "writeups" : "entries"}
            </p>
          </div>
        )}
      </section>
      {!matches.length ? (
        <p className="catalogue-empty reading-measure">No entries match.</p>
      ) : !isExperiments ? (
        rows(matches)
      ) : (
        <>
          {events.length > 0 && (
            <section
              className="catalogue-section"
              aria-labelledby="ctf-writeups"
            >
              <header className="catalogue-section-heading">
                <h2 id="ctf-writeups" className="caps">
                  CTF writeups
                </h2>
                <nav
                  aria-label="CTF events"
                  className="filter-chips catalogue-event-links"
                >
                  {events.map(([name]) => (
                    <a
                      key={name}
                      href={"#event-" + catalogueLabelId(name)}
                      className="folio-link"
                    >
                      {name}
                    </a>
                  ))}
                </nav>
              </header>
              {events.map(([name, records]) => (
                <details
                  key={name}
                  open
                  id={"event-" + catalogueLabelId(name)}
                  className="catalogue-event"
                >
                  <summary className="filter-chip scoop">
                    <span>{name}</span>{" "}
                    <span className="filter-count">
                      {records.length}{" "}
                      {records.length === 1 ? "writeup" : "writeups"}
                    </span>
                  </summary>
                  {rows(records, true)}
                </details>
              ))}
            </section>
          )}
          {eventGroups.has("") && (
            <section
              className="catalogue-section"
              aria-labelledby="other-experiments"
            >
              <h2 id="other-experiments" className="caps">
                Other experiments
              </h2>
              {rows(eventGroups.get("") ?? [], true)}
            </section>
          )}
        </>
      )}
    </>
  );
}
