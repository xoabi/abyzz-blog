import {
  ReadingArticle,
  readingComponents,
} from "@/components/reading/reading-article";
import { getArchiveEntryBySlug, getAllArchiveEntries } from "@/lib/archive";
import { createMetadata } from "@/lib/metadata";
import { evaluateReadingMdx } from "@/lib/reading-mdx";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type ArchivePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  const entries = await getAllArchiveEntries();

  return entries.map((entry) => ({
    slug: entry.slug,
  }));
}

export async function generateMetadata({
  params,
}: ArchivePageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getArchiveEntryBySlug(slug);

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
    path: `/archive/${encodeURIComponent(slug)}`,
    noIndex: Boolean(entry.frontmatter.draft),
  });
}

export default async function ArchiveEntryPage({ params }: ArchivePageProps) {
  const { slug } = await params;

  const entry = await getArchiveEntryBySlug(slug);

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

  const entries = await getAllArchiveEntries();
  const index = entries.findIndex((item) => item.slug === slug);

  return (
    <ReadingArticle
      list={{ href: "/archive", title: "Lab Notes" }}
      number={index >= 0 ? entries.length - index : 0}
      source={entry.source}
      sha256={entry.sha256}
      frontmatter={entry.frontmatter}
    >
      <Content components={readingComponents} />
    </ReadingArticle>
  );
}
