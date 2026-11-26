import Link from "next/link";
import type { ReactNode } from "react";

type Project = {
  id: string;
  name: string;
  title: string;
  description: string;
  meta: string;
};

const PROJECTS: Project[] = [
  {
    id: "loom",
    name: "Loom",
    title:
      "An AI writing companion that thinks alongside you, allowing you to capture ideas, edits, and drafts in one focused space.",
    description:
      "I designed Loom, a focused writing surface where ideas, edits, and drafts coexist without the chat clutter.",
    meta: "Design Engineer, 2024",
  },
  {
    id: "atlas",
    name: "Atlas Studio",
    title: "A two week brand and product sprint for a creative studio.",
    description:
      "End to end identity, marketing site, and a small product surface designed to feel quietly confident across every touchpoint.",
    meta: "Product & Brand Designer, 2025",
  },
  {
    id: "rhythm",
    name: "Rhythm",
    title: "Calm analytics for indie founders.",
    description:
      "A weekly digest that turns raw product data into a simple narrative. Built so you can read it on a Sunday with coffee.",
    meta: "Founder & Designer, 2024",
  },
  {
    id: "groove",
    name: "Groove",
    title:
      "Reimagining the booking flow for a music school, assisting thousands of students in finding the right lessons.",
    description:
      "I led a redesign of the lesson booking experience, cutting drop off in half and making the schedule feel like a calendar people actually want to open.",
    meta: "Lead Designer, 2023",
  },
  {
    id: "fieldnote",
    name: "Fieldnote",
    title:
      "A pocket sized research tool for design teams that want to get out of their docs and into the world.",
    description:
      "Capture quotes, tag patterns, and synthesize themes in one place. The interface stays out of the way so the thinking can happen.",
    meta: "Design Engineer, 2024",
  },
  {
    id: "talkback",
    name: "Talkback",
    title: "A friendlier interface for talking to language models.",
    description:
      "An exploration of how AI chat could feel less like a terminal and more like a conversation with a curious friend.",
    meta: "Independent Project, 2025",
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
            Example design and engineering case studies.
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
              <p className="micro-label mt-auto">{project.meta}</p>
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
