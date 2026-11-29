import { SakugaPress } from "@/components/ui/sakuga-press";
import Link from "next/link";
import type { ReactNode } from "react";

const SECTIONS = [
  {
    id: "lab-notes",
    title: "Lab Notes",
    href: "/archive",
    summary: "Research, digital forensics, and things I’ve learned.",
  },
  {
    id: "experiments",
    title: "Experiments",
    href: "/operations",
    summary: "CTF writeups, experiments, and tools in practice.",
  },
  {
    id: "gadgets",
    title: "Gadgets",
    href: "/projects",
    summary: "Projects and prototypes.",
  },
] as const;

export function Hero(): ReactNode {
  return (
    <>
      <section
        id="intro"
        data-spine="Introduction"
        className="home-intro registration"
      >
        <p className="micro-label">Abijith Anna</p>
        <h1 className="page-heading">abyzz</h1>
        <p className="home-description">
          Notes on cybersecurity and digital forensics, from research to
          hands-on experiments.
        </p>
        <SakugaPress quiet>
          <Link
            href="/archive"
            prefetch={false}
            className="button button-primary cursor-target"
          >
            Read Lab Notes <span aria-hidden="true">→</span>
          </Link>
        </SakugaPress>
      </section>
      <div className="home-sections">
        {SECTIONS.map(({ id, title, href, summary }) => (
          <section id={id} key={id} data-spine={title}>
            <Link
              href={href}
              prefetch={false}
              className="panel home-card cursor-target"
            >
              <h2>{title}</h2>
              <span aria-hidden="true" className="home-card-arrow">
                ↗
              </span>
              <p>{summary}</p>
            </Link>
          </section>
        ))}
      </div>
    </>
  );
}
