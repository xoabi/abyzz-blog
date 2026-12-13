import { BeltIndex } from "@/components/reading/belt-index";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getGadgets } from "@/lib/gadgets";
import { RecordDate } from "@/components/reading/record-date";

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
        className="gadget-index"
        items={gadgets.map(({ slug, frontmatter: gadget }, index) => ({
          href: "/projects/" + slug,
          ordinal: String(index + 1),
          title: gadget.title,
          summary: gadget.summary,
          meta: (
            <>
              <span className="gadget-stack">
                {gadget.stack.map((tool) => (
                  <span key={tool} className="take-mark scoop">
                    {tool}
                  </span>
                ))}
              </span>
              <span className="gadget-details">
                <span>{gadget.status}</span>
                <span>
                  <RecordDate iso={gadget.started} draft={gadget.draft} />
                  {gadget.finished && (
                    <>
                      {" "}
                      – <RecordDate iso={gadget.finished} />
                    </>
                  )}
                </span>
              </span>
            </>
          ),
        }))}
      />
    </main>
  );
}
