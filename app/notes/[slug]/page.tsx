import {
  ReadingArticle,
  readingComponents,
} from "@/components/reading/reading-article";
import { getNoteBySlug, getAllNotes } from "@/lib/notes";
import { createMetadata } from "@/lib/metadata";
import { evaluateReadingMdx } from "@/lib/reading-mdx";
import { withEmptyExportParam } from "@/lib/static-export";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type ArchivePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  const entries = await getAllNotes();

  return withEmptyExportParam(
    entries.map(({ slug }) => ({ slug })),
    { slug: "_empty" }
  );
}

export async function generateMetadata({
  params,
}: ArchivePageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getNoteBySlug(slug);

  if (
    !entry ||
    (process.env.NODE_ENV === "production" && entry.frontmatter.draft)
  ) {
    return {
      title: "Lab note not found",
    };
  }

  return createMetadata({
    title: entry.frontmatter.title,
    description: entry.frontmatter.summary,
    path: `/notes/${encodeURIComponent(slug)}`,
    noIndex: Boolean(entry.frontmatter.draft),
  });
}

export default async function ArchiveEntryPage({ params }: ArchivePageProps) {
  const { slug } = await params;

  const entry = await getNoteBySlug(slug);

  if (
    !entry ||
    (process.env.NODE_ENV === "production" && entry.frontmatter.draft)
  ) {
    notFound();
  }

  const { default: Content } = await evaluateReadingMdx(
    entry.source,
    import.meta.url
  );

  const entries = await getAllNotes();
  const index = entries.findIndex((item) => item.slug === slug);

  return (
    <ReadingArticle
      list={{ href: "/notes", title: "Lab Notes" }}
      number={index >= 0 ? entries.length - index : 0}
      source={entry.source}
      sha256={entry.sha256}
      frontmatter={entry.frontmatter}
    >
      <Content components={readingComponents} />
    </ReadingArticle>
  );
}
