import {
  getPublishedMeterRecords,
  METER_RENDER_TIME,
} from "@/lib/meter-catalog";
import { EvidenceMeter } from "@/components/ui/evidence-meter";
import { worldlineFromHash } from "@/lib/meter";
import Link from "next/link";
import localFont from "next/font/local";
import type { ComponentProps, ReactNode } from "react";
import { AttractorFieldLinks } from "./attractor-field-links";
import { CodeBlock } from "./code-block";
import { observationTime } from "./reading-format";
import { EntryContents } from "./entry-contents";
import { EntryImage } from "./entry-image";
import { RecordDate } from "./record-date";
import { StanceStamp } from "./stance-stamp";
import type { TakeFields } from "@/lib/takes";
import { getEntryLayout } from "@/lib/reading-mdx";
import styles from "./reading.module.css";

const initials = localFont({
  src: "../../app/fonts/garamond-initials.woff2",
  variable: "--font-initials",
  adjustFontFallback: false,
  preload: false,
});

export const readingComponents = {
  pre: CodeBlock,
  img: ({ src, alt, width, height }: ComponentProps<"img">) =>
    typeof src === "string" && Number(width) > 0 && Number(height) > 0 ? (
      <EntryImage
        src={src}
        alt={alt || "Entry illustration"}
        width={Number(width)}
        height={Number(height)}
      />
    ) : (
      alt
    ),
  table: (props: ComponentProps<"table">) => (
    <div className={styles.table} role="region" aria-label="Table" tabIndex={0}>
      <table {...props} />
    </div>
  ),
};

type ReadingArticleProps = {
  list: { href: string; title: string };
  number: number;
  source: string;
  sha256: string;
  frontmatter: {
    id?: string;
    title: string;
    summary: string;
    date: string;
    category: string;
    field?: string;
    ctf?: string;
    vulnerability?: string;
    challengeNumber?: number;
    event?: string;
    challenge?: string;
    difficulty?: string;
    finished?: string;
    status?: string;
    points?: string | number;
    tags?: string[];
    draft?: boolean;
    take?: TakeFields;
    annotations?: string[];
    revision?: string;
    revisions?: string[];
  };
  children: ReactNode;
};

export async function ReadingArticle({
  list,
  number,
  source,
  sha256,
  frontmatter,
  children,
}: ReadingArticleProps) {
  const count = (await getPublishedMeterRecords()).length;
  const { headings, dropInitial } = getEntryLayout(source);
  const hasHeadings = headings.length > 0;
  const suppliedId =
    typeof frontmatter.id === "string" ? frontmatter.id.trim() : "";
  const record =
    suppliedId ||
    (list.href === "/notes" ? "LN-" : "EX-") + String(number).padStart(3, "0");
  const revisions = Array.isArray(frontmatter.revisions)
    ? frontmatter.revisions
    : [];
  const lastRevision = revisions.findLast(
    (value) => typeof value === "string" && value.trim()
  );
  const revision =
    typeof frontmatter.revision === "string" && frontmatter.revision.trim()
      ? frontmatter.revision
      : lastRevision || "A";
  const status = frontmatter.draft
    ? "Draft"
    : (frontmatter.status ?? "Published");
  const experiment = list.href === "/experiments";
  const event = frontmatter.ctf || frontmatter.event;
  const catalogue = experiment
    ? ("/experiments" as const)
    : list.href === "/notes"
      ? ("/notes" as const)
      : undefined;
  const chips = experiment
    ? [
        frontmatter.field || frontmatter.category,
        frontmatter.vulnerability,
        frontmatter.challengeNumber === undefined
          ? undefined
          : "Challenge " + frontmatter.challengeNumber,
        frontmatter.difficulty,
      ].filter(Boolean)
    : [];
  const annotations = Array.isArray(frontmatter.annotations)
    ? frontmatter.annotations.filter(
        (note) => typeof note === "string" && note.trim()
      )
    : [];

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={`${styles.entryPage} ${initials.variable}`}
    >
      <article data-post="" data-entry-contents={hasHeadings}>
        <header id="overview" className={styles.entryHeader}>
          <div className={styles.entryHeadline}>
            <div className={styles.entryKicker}>
              <Link href={list.href} scroll={false}>
                {list.title}
              </Link>{" "}
              / {record}
            </div>
            <h1>{frontmatter.title}</h1>
          </div>
          <EvidenceMeter
            worldline={worldlineFromHash(sha256)}
            count={count}
            builtAt={METER_RENDER_TIME}
            record
          />
          <div className={styles.entryMeta}>
            <span>
              Born <RecordDate iso={frontmatter.date} />
            </span>
            <span>Rev {revision}</span>
            {frontmatter.finished && (
              <span>
                Finished <RecordDate iso={frontmatter.finished} />
              </span>
            )}
            <span>Field {frontmatter.category}</span>
            <span>Status {frontmatter.draft ? "DRAFT" : status}</span>
            <span>{observationTime(source)}</span>
            {frontmatter.event && <span>{frontmatter.event}</span>}
            {frontmatter.challenge && <span>{frontmatter.challenge}</span>}
            {frontmatter.difficulty && <span>{frontmatter.difficulty}</span>}
            {frontmatter.points !== undefined && (
              <span>{frontmatter.points} points</span>
            )}
          </div>
        </header>

        <div className={styles.entryColumns}>
          {hasHeadings && <EntryContents headings={headings} />}
          <div className={styles.entryColumn} data-entry-column>
            {frontmatter.take && (
              <section className={styles.verdict} aria-label="Take verdict">
                <div className={styles.verdictSubject}>
                  <span className="take-mark scoop">Take</span>
                  <strong>
                    {frontmatter.take.subject || frontmatter.title}
                  </strong>
                  <StanceStamp stance={frontmatter.take.stance} />
                </div>
                {frontmatter.take.verdict && <p>{frontmatter.take.verdict}</p>}
                {frontmatter.take.released && (
                  <div className={styles.verdictDate}>
                    Released <RecordDate iso={frontmatter.take.released} />
                  </div>
                )}
              </section>
            )}
            {frontmatter.summary && (
              <p className={styles.entryIntro}>{frontmatter.summary}</p>
            )}
            {experiment && (chips.length > 0 || event) && (
              <ul
                className={styles.tags}
                aria-label="Experiment details"
                role="list"
              >
                {chips.map((label, index) => (
                  <li key={index}>
                    <span className={styles.tag + " scoop"}>{label}</span>
                  </li>
                ))}
                {event && (
                  <li>
                    {frontmatter.ctf ? (
                      <Link
                        href={"/experiments?event=" + encodeURIComponent(event)}
                        className={styles.tag + " scoop"}
                      >
                        {event}
                      </Link>
                    ) : (
                      <span className={styles.tag + " scoop"}>{event}</span>
                    )}
                  </li>
                )}
              </ul>
            )}
            <AttractorFieldLinks
              tags={frontmatter.tags}
              {...(catalogue && { catalogue })}
            />
            <div
              className={`prose-content ${styles.prose}`}
              data-entry-prose
              data-drop-initial={dropInitial}
            >
              {children}
            </div>
          </div>
          <aside
            className={styles.entrySide}
            aria-label="Entry notes and provenance"
          >
            {annotations.length > 0 && (
              <div className={styles.entryMargin}>
                <ol className={styles.annotations} aria-label="Annotations">
                  {annotations.map((annotation, index) => (
                    <li key={index}>
                      <span className="index-number" aria-hidden="true">
                        {index + 1}
                      </span>
                      {annotation}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <section
              className={`${styles.provenance} scoop`}
              aria-labelledby="provenance-heading"
            >
              <h2 className="caps" id="provenance-heading">
                Provenance
              </h2>
              <dl>
                <dt>ID</dt>
                <dd>{record}</dd>
                <dt>Born</dt>
                <dd>
                  <RecordDate iso={frontmatter.date} />
                </dd>
                <dt>Rev</dt>
                <dd>{revision}</dd>
                <dt>Status</dt>
                <dd>{status}</dd>
                <dt>Field</dt>
                <dd>{frontmatter.category}</dd>
                <dt>SHA-256</dt>
                <dd>{sha256}</dd>
              </dl>
            </section>
          </aside>
        </div>
      </article>
    </main>
  );
}
