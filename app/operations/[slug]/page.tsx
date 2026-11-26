import {
  ReadingArticle,
  readingComponents,
} from "@/components/reading/reading-article";
import { getOperationBySlug, getAllOperations } from "@/lib/operations";
import { createMetadata } from "@/lib/metadata";
import { evaluate } from "@mdx-js/mdx";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import * as runtime from "react/jsx-runtime";

type OperationPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateStaticParams() {
  const operations = await getAllOperations();

  return operations.map((operation) => ({
    slug: operation.slug,
  }));
}

export async function generateMetadata({
  params,
}: OperationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const operation = await getOperationBySlug(slug);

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
    path: `/operations/${encodeURIComponent(slug)}`,
    noIndex: Boolean(operation.frontmatter.draft),
  });
}

export default async function OperationPage({ params }: OperationPageProps) {
  const { slug } = await params;

  const operation = await getOperationBySlug(slug);

  if (
    !operation ||
    (process.env.NODE_ENV === "production" && operation.frontmatter.draft)
  ) {
    notFound();
  }

  const { default: Content } = await evaluate(operation.source, {
    ...runtime,
    baseUrl: import.meta.url,
  });

  const operations = await getAllOperations();
  const index = operations.findIndex((item) => item.slug === slug);

  return (
    <ReadingArticle
      list={{ href: "/operations", title: "Experiments" }}
      number={index >= 0 ? operations.length - index : 0}
      source={operation.source}
      frontmatter={operation.frontmatter}
    >
      <Content components={readingComponents} />
    </ReadingArticle>
  );
}
