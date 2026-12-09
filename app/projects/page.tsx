import { BeltIndex } from "@/components/reading/belt-index";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getGadgets } from "@/lib/gadgets";

export const metadata: Metadata = createMetadata({
  title: sitePages.projects.label,
  description: "Tools and prototypes from the lab.",
  path: sitePages.projects.href,
});

export default async function ProjectsPage(): Promise<ReactNode> {
  const gadgets = await getGadgets();
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
      <header>
        <h1 className="editorial-title">{sitePages.projects.label}</h1>
        <p className="editorial-lead reading-measure">
          Tools and prototypes from the lab.
        </p>
      </header>
      <BeltIndex
        items={gadgets.map(({ slug, frontmatter: gadget }) => ({
          href: "/projects/" + slug,
          ordinal: gadget.id,
          title: gadget.title,
          summary: gadget.summary,
          meta: (
            <>
              {gadget.stack.join(" · ")} · {gadget.status} ·{" "}
              <time dateTime={gadget.started}>{gadget.started}</time>
              {gadget.finished && (
                <>
                  {" "}
                  to <time dateTime={gadget.finished}>{gadget.finished}</time>
                </>
              )}
              {gadget.draft && " · Draft"}
            </>
          ),
        }))}
      />
    </main>
  );
}
