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
import { logLabel, observationTime } from "./reading-format";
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
  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <article className={styles.article} data-post="">
        <header id="overview" data-spine="Overview">
          <Link
            href={list.href}
            prefetch={false}
            className="text-link micro-label cursor-target inline-flex min-h-11 items-center"
          >
            ← {list.title}
          </Link>
          <h1 className="page-heading mt-3">{frontmatter.title}</h1>

          <p className="text-body text-ink-dim mt-5 leading-relaxed">
            {frontmatter.summary}
          </p>

          <div className={`${styles.recordMeta} ${styles.articleMeta}`}>
            {number > 0 && <span>{logLabel(number)}</span>}
            <time dateTime={frontmatter.date}>{frontmatter.date}</time>
            <span>{observationTime(source)}</span>
            {frontmatter.event && <span>{frontmatter.event}</span>}
            <span>{frontmatter.category}</span>
            {frontmatter.difficulty && <span>{frontmatter.difficulty}</span>}
            {frontmatter.draft && <span>Draft</span>}
          </div>
          <AttractorFieldLinks tags={frontmatter.tags} />
          <EvidenceMeter
            worldline={worldlineFromHash(sha256)}
            count={count}
            builtAt={METER_RENDER_TIME}
          />
        </header>

        <div className={`prose-content ${styles.prose}`}>{children}</div>
      </article>
    </main>
  );
}
