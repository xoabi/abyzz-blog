import { ContactCard } from "@/components/contact/contact-card";
import { StubLink } from "@/components/ui/stub-link";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: sitePages.about.label,
  description: "About Abijith Anna and how to get in touch.",
  path: sitePages.about.href,
});

export default function AboutPage(): ReactNode {
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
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
          I work on digital forensics, incident response, and security tooling.
          This blog collects my technical notes, experiments, and CTF writeups.
        </p>
        <StubLink href="/license">View profile</StubLink>
      </header>

      <ContactCard />

      <section
        id="credits"
        data-spine="Credits"
        aria-labelledby="credits-heading"
        className="editorial-credits"
      >
        <h2 id="credits-heading">Credits</h2>
        <ul className="reading-measure">
          <li>
            Audio is streamed from YouTube embeds.{" "}
            <a className="folio-link" href="https://www.youtube.com/t/terms">
              YouTube Terms of Service
            </a>
            {" · "}
            <a
              className="folio-link"
              href="https://policies.google.com/privacy"
            >
              Google Privacy Policy
            </a>
          </li>
          <li>
            Original portfolio template by{" "}
            <a
              className="folio-link"
              href="https://pro.reactbits.dev/docs/templates/portfolio-template"
            >
              React Bits Pro
            </a>
          </li>
          <li>
            The worldline trace was inspired by{" "}
            <a
              className="folio-link"
              href="https://cursify.ui-layouts.com/components/canvas-cursor"
            >
              Cursify&apos;s canvas cursor
            </a>
            .
          </li>
          <li>
            EB Garamond, EB Garamond Initials, DotGothic16 and Doto are
            distributed under the SIL Open Font License.
          </li>
          <li>
            Interface sounds use{" "}
            <a
              className="folio-link"
              href="https://github.com/KilledByAPixel/ZzFX"
            >
              Frank Force&apos;s ZzFX
            </a>{" "}
            under the MIT licence.
          </li>
          <li>
            Divergence meter lettering is BO NX by Black Ore Design, copyright
            5pb./Nitroplus. This unlicensed fan font is used on a non-commercial
            personal site and will be removed on request.
          </li>
          <li>
            The schematic wallpaper was uploaded by the author. Its source is
            unknown. It will be removed or replaced on request.
          </li>
          <li>
            The lab badge is the author&apos;s vectorisation of the franchise
            lab emblem. It will be removed or replaced on request.
          </li>
        </ul>
      </section>
    </main>
  );
}
