import { ContactCard } from "@/components/contact/contact-card";
import { StubLink } from "@/components/ui/stub-link";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DiskReader } from "@/components/layout/disk-reader";

export const metadata: Metadata = createMetadata({
  title: sitePages.about.label,
  description: "About Abijith Anna and how to get in touch.",
  path: sitePages.about.href,
});

export default function AboutPage(): ReactNode {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="editorial-page about-layout"
    >
      <div>
        <header id="member" data-spine="About" className="dossier-sheet scoop">
          <p className="caps dossier-label">{sitePages.about.label}</p>
          <h1 className="editorial-title">Abijith Anna</h1>
          <dl className="dossier-fields">
            <dt className="caps">Focus</dt>
            <dd>Digital forensics, incident response, security tooling</dd>
            <dt className="caps">Records</dt>
            <dd>Lab notes, experiments, CTF writeups</dd>
          </dl>
          <p className="editorial-lead reading-measure">
            I work on digital forensics, incident response, and security
            tooling. This blog collects my technical notes, experiments, and CTF
            writeups.
          </p>
          <StubLink href="/profile">View profile</StubLink>
        </header>

        <ContactCard />
      </div>
      <DiskReader />
    </main>
  );
}
