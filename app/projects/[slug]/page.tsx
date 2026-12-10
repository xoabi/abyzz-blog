import {
  ReadingArticle,
  readingComponents,
} from "@/components/reading/reading-article";
import { ExternalStubLink } from "@/components/ui/stub-link";
import { getGadget, getGadgets } from "@/lib/gadgets";
import { createMetadata } from "@/lib/metadata";
import { evaluateReadingMdx } from "@/lib/reading-mdx";
import { withEmptyExportParam } from "@/lib/static-export";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export async function generateStaticParams() {
  return withEmptyExportParam(
    (await getGadgets()).map(({ slug }) => ({ slug })),
    { slug: "_empty" }
  );
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const entry = await getGadget(slug);
  if (!entry) return { title: "Gadget not found" };
  return createMetadata({
    title: entry.frontmatter.title,
    description: entry.frontmatter.summary,
    path: "/projects/" + slug,
    noIndex: entry.frontmatter.draft,
  });
}

export default async function GadgetPage({ params }: Props) {
  const entry = await getGadget((await params).slug);
  if (!entry) notFound();
  const { frontmatter: gadget, source, sha256 } = entry;
  const { default: Content } = await evaluateReadingMdx(
    source,
    import.meta.url
  );
  return (
    <ReadingArticle
      list={{ href: "/projects", title: "Gadgets" }}
      number={0}
      source={source}
      sha256={sha256}
      frontmatter={{
        ...gadget,
        date: gadget.started,
        category: gadget.stack.join(" · "),
        status: gadget.status,
      }}
    >
      <Content components={readingComponents} />
      {gadget.highlights.length > 0 && (
        <section>
          <h2>Highlights</h2>
          <ul>
            {gadget.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Links</h2>
        <ExternalStubLink href={gadget.repo} label="View on GitHub" />
      </section>
    </ReadingArticle>
  );
}
