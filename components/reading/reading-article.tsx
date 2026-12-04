import {
  getPublishedMeterRecords,
  METER_RENDER_TIME,
} from "@/lib/meter-catalog";
import { EvidenceMeter } from "@/components/ui/evidence-meter";
import { worldlineFromHash } from "@/lib/meter";
import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ReactNode } from "react";
import { AttractorFieldLinks } from "./attractor-field-links";
import { CodeBlock } from "./code-block";
import { observationTime } from "./reading-format";
import { EntryContents } from "./entry-contents";
import styles from "./reading.module.css";

export const readingComponents: MDXComponents = {
  pre: CodeBlock,
  table: (props) => (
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
    title: string;
    summary: string;
    date: string;
    category: string;
    event?: string;
    difficulty?: string;
    tags?: string[];
    draft?: boolean;
    annotations?: string[];
    revision?: string;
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
  const record =
    (list.href === "/archive" ? "LN-" : "EX-") +
    String(number).padStart(3, "0");
  const revision = frontmatter.revision || "A";
  const annotations = Array.isArray(frontmatter.annotations)
    ? frontmatter.annotations.filter(
        (note) => typeof note === "string" && note.trim()
      )
    : [];

  return (
    <main id="main-content" tabIndex={-1} className={styles.entryPage}>
      <article data-post="">
        <header id="overview" className={styles.entryHeader}>
          <div>
            <div className={styles.entryKicker}>
              <Link href={list.href}>{list.title}</Link> / {record}
            </div>
            <h1>{frontmatter.title}</h1>
            <div className={styles.entryMeta}>
              <span>
                Born <time dateTime={frontmatter.date}>{frontmatter.date}</time>
              </span>
              <span>Rev {revision}</span>
              <span>{frontmatter.category}</span>
              <span>{observationTime(source)}</span>
              {frontmatter.event && <span>{frontmatter.event}</span>}
              {frontmatter.difficulty && <span>{frontmatter.difficulty}</span>}
              {frontmatter.draft && <span>Draft</span>}
            </div>
          </div>
          <EvidenceMeter
            worldline={worldlineFromHash(sha256)}
            count={count}
            builtAt={METER_RENDER_TIME}
          />
        </header>

        <div className={styles.entryColumns}>
          <EntryContents />
          <div className={styles.entryColumn} data-entry-column>
            <p className={styles.entryIntro}>{frontmatter.summary}</p>
            <AttractorFieldLinks tags={frontmatter.tags} />
            <div className={`prose-content ${styles.prose}`} data-entry-prose>
              {children}
            </div>
          </div>
          <aside
            className={styles.entryMargin}
            aria-label="Annotations and provenance"
          >
            {!!annotations.length && (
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
                <dd>{frontmatter.date}</dd>
                <dt>Rev</dt>
                <dd>{revision}</dd>
                <dt>Status</dt>
                <dd>{frontmatter.draft ? "Draft" : "Published"}</dd>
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
