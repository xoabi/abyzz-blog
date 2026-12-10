import {
  ReadingArticle,
  readingComponents,
} from "@/components/reading/reading-article";
import { getExperimentBySlug, getAllExperiments } from "@/lib/experiments";
import { createMetadata } from "@/lib/metadata";
import { evaluateReadingMdx } from "@/lib/reading-mdx";
import { withEmptyExportParam } from "@/lib/static-export";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type OperationPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  const operations = await getAllExperiments();

  return withEmptyExportParam(
    operations.map(({ slug }) => ({ slug })),
    { slug: "_empty" }
  );
}

export async function generateMetadata({
  params,
}: OperationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const operation = await getExperimentBySlug(slug);

  if (
    !operation ||
    (process.env.NODE_ENV === "production" && operation.frontmatter.draft)
  ) {
    return {
      title: "Experiment not found",
    };
  }

  return createMetadata({
    title: operation.frontmatter.title,
    description: operation.frontmatter.summary,
    path: `/experiments/${encodeURIComponent(slug)}`,
    noIndex: Boolean(operation.frontmatter.draft),
  });
}

export default async function OperationPage({ params }: OperationPageProps) {
  const { slug } = await params;

  const operation = await getExperimentBySlug(slug);

  if (
    !operation ||
    (process.env.NODE_ENV === "production" && operation.frontmatter.draft)
  ) {
    notFound();
  }

  const { default: Content } = await evaluateReadingMdx(
    operation.source,
    import.meta.url,
    operation.format
  );

  const operations = await getAllExperiments();
  const index = operations.findIndex((item) => item.slug === slug);

  return (
    <ReadingArticle
      list={{ href: "/experiments", title: "Experiments" }}
      number={index >= 0 ? operations.length - index : 0}
      source={operation.source}
      sha256={operation.sha256}
      frontmatter={operation.frontmatter}
    >
      <Content components={readingComponents} />
    </ReadingArticle>
  );
}
