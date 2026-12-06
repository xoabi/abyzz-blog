import { BeltIndex } from "@/components/reading/belt-index";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: sitePages.projects.label,
  description: "Interface and product design concepts.",
  path: sitePages.projects.href,
});

export default function ProjectsPage(): ReactNode {
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
      <header>
        <h1 className="editorial-title">{sitePages.projects.label}</h1>
        <p className="editorial-lead reading-measure">
          Interface and product design concepts.
        </p>
      </header>
      <BeltIndex items={[]} />
    </main>
  );
}
