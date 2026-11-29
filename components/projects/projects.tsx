import Link from "next/link";
import type { ReactNode } from "react";

type Project = {
  id: string;
  name: string;
  title: string;
  description: string;
};

const PROJECTS: Project[] = [
  {
    id: "loom",
    name: "Loom",
    title: "A workspace for writing with AI.",
    description:
      "Keep ideas and revision notes beside the draft they belong to.",
  },
  {
    id: "atlas",
    name: "Atlas Studio",
    title: "A brand and website concept for a creative studio.",
    description:
      "Use one visual identity across the studio site and a small product interface.",
  },
  {
    id: "rhythm",
    name: "Rhythm",
    title: "A weekly product analytics digest.",
    description:
      "Summarize changes in the metrics a small team follows each week.",
  },
  {
    id: "groove",
    name: "Groove",
    title: "A music lesson booking concept.",
    description:
      "Let students compare lesson times and book from the school calendar.",
  },
  {
    id: "fieldnote",
    name: "Fieldnote",
    title: "A field research notebook for design teams.",
    description:
      "Capture interview quotes, tag observations, and group them into themes.",
  },
  {
    id: "talkback",
    name: "Talkback",
    title: "A focused interface for language model chat.",
    description:
      "Keep the conversation and its working context together in one view.",
  },
];

export type ProjectsProps = {
  withHeadline?: boolean;
  viewMoreVisible?: boolean;
};

export function Projects({
  withHeadline = false,
  viewMoreVisible = false,
}: ProjectsProps): ReactNode {
  const items = viewMoreVisible ? PROJECTS.slice(0, 4) : PROJECTS;
  const CardHeading = withHeadline ? "h3" : "h2";

  return (
    <section aria-label="Project case studies">
      {withHeadline && (
        <div className="mb-6">
          <h2 className="text-title font-semibold tracking-tight">Gadgets</h2>
          <p className="text-body text-ink-dim mt-3">
            Interface and product design concepts.
          </p>
        </div>
      )}

      <ul className="grid gap-5 sm:grid-cols-2">
        {items.map((project, index) => (
          <li
            key={project.id}
            id={project.id}
            data-spine={project.name}
            className="panel min-w-0"
          >
            <article className="flex h-full flex-col gap-4 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="micro-label">
                  G-{String(index + 1).padStart(2, "0")}
                </span>
                <CardHeading className="text-lead font-semibold tracking-tight">
                  {project.name}
                </CardHeading>
              </div>

              <div
                className="border-line bg-bg-raised grid aspect-[5/2] grid-cols-[2fr_1fr] gap-3 overflow-hidden border p-4"
                aria-hidden="true"
              >
                <div className="border-line grid content-center gap-2 border p-3">
                  <span className="bg-ink-faint h-px w-full" />
                  <span className="bg-ink-faint h-px w-2/3" />
                  <span className="bg-ink-faint h-px w-1/3" />
                </div>
                <div className="grid grid-rows-[1fr_2fr] gap-2">
                  <span className="border-line border" />
                  <span className="border-line border" />
                </div>
              </div>

              <p className="text-body font-medium">{project.title}</p>
              <p className="text-body text-ink-dim leading-relaxed">
                {project.description}
              </p>
            </article>
          </li>
        ))}
      </ul>

      {viewMoreVisible && (
        <Link href="/projects" className="button cursor-target mt-6">
          View all gadgets <span aria-hidden="true">↗</span>
        </Link>
      )}
    </section>
  );
}
