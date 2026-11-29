import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: sitePages.profile.label,
  description:
    "Current work, focus areas, and selected CTF results for Abijith Anna.",
  path: sitePages.profile.href,
});

const focusAreas = [
  "Digital Forensics",
  "Incident Response",
  "CTFs",
  "OSINT",
  "Security Tooling",
] as const;

const results = [
  {
    name: "CICADA 3301 CTF",
    organizer: "GDG on-campus SIES GST",
    placement: "1st",
  },
  {
    name: "Chakravyuha CTF '26",
    organizer: "LTCE",
    placement: "2nd",
  },
  {
    name: "Shaastra CTF '26",
    organizer: "IIT Madras",
    placement: "5th",
  },
] as const;

export default function LicensePage(): ReactNode {
  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <header id="profile" data-spine="Profile">
        <p className="micro-label">{sitePages.profile.label}</p>
        <h1 className="page-heading mt-3">Abijith Anna</h1>
        <p className="text-body text-ink-dim mt-6">
          Cybersecurity · DFIR · CTF
        </p>
      </header>

      <div className="mt-12 grid items-start gap-10 lg:grid-cols-[3fr_2fr]">
        <section
          id="current-work"
          data-spine="Current work"
          className="panel min-w-0 p-5 sm:p-7"
        >
          <h2 className="micro-label">Current work</h2>
          <p className="text-lead mt-4 font-semibold">Cybersecurity Intern</p>
          <p className="text-body text-ink-dim mt-1">Cyber Secured India</p>
          <p className="text-body text-ink-dim mt-4 max-w-prose leading-relaxed">
            Working across offensive and defensive security research, with a
            focus on OSINT, Linux, digital forensics, and cybersecurity
            methodology.
          </p>
        </section>

        <section id="focus" data-spine="Focus">
          <h2 className="micro-label">Focus</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {focusAreas.map((area) => (
              <li
                key={area}
                className="rounded-control border-line text-caption text-ink-dim border px-3 py-2"
              >
                {area}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section id="ctf-results" data-spine="CTF results" className="mt-12">
        <h2 className="text-section font-semibold tracking-tight">
          CTF results
        </h2>
        <ul className="divide-line border-line mt-4 divide-y border-y">
          {results.map(({ name, organizer, placement }) => (
            <li
              key={name}
              className="grid grid-cols-[1fr_auto] items-baseline gap-4 py-4"
            >
              <div>
                <p className="font-medium">{name}</p>
                <p className="text-caption text-ink-dim mt-1">{organizer}</p>
              </div>
              <p className="text-caption font-mono">{placement}</p>
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="Related pages" className="mt-8 flex flex-wrap gap-3">
        <Link href="/operations" className="button cursor-target">
          Experiments
        </Link>
        <Link href="/projects" className="button cursor-target">
          Gadgets
        </Link>
      </nav>
    </main>
  );
}
