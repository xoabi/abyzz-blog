import { Projects } from "@/components/projects/projects";
import { createMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: "Gadgets",
  description: "Example design and engineering case studies.",
  path: "/projects",
});

export default function ProjectsPage(): ReactNode {
  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <header id="gadgets" data-spine="Gadgets">
        <h1 className="page-heading">Gadgets</h1>
        <p className="text-body text-ink-dim mt-6">
          Example design and engineering case studies.
        </p>
      </header>
      <div className="mt-10">
        <Projects />
      </div>
    </main>
  );
}
