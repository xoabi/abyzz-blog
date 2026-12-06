import { ContactCard } from "@/components/contact/contact-card";
import { createMetadata } from "@/lib/metadata";
import { musicTracks } from "@/lib/music";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: sitePages.about.label,
  description: "About Abijith Anna and how to get in touch.",
  path: sitePages.about.href,
});

export default function AboutPage(): ReactNode {
  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <header id="member" data-spine="About">
        <p className="micro-label">{sitePages.about.label}</p>
        <h1 className="page-heading mt-3">Abijith Anna</h1>
        <p className="text-body text-ink-dim mt-6 max-w-prose leading-relaxed">
          I work on digital forensics, incident response, and security tooling.
          This blog collects my technical notes, experiments, and CTF writeups.
        </p>
        <Link href="/license" className="button cursor-target mt-6">
          View profile <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <ContactCard />

      <section
        id="credits"
        data-spine="Credits"
        aria-labelledby="credits-heading"
        className="border-line mt-16 border-t pt-6"
      >
        <h2
          id="credits-heading"
          className="text-section font-semibold tracking-tight"
        >
          Credits
        </h2>
        <ul className="text-body text-ink-dim mt-3 grid gap-1">
          <li>
            Portfolio template by{" "}
            <a
              className="text-link inline-flex min-h-11 items-center"
              href="https://pro.reactbits.dev/docs/templates/portfolio-template"
            >
              React Bits Pro
            </a>
          </li>
          <li>
            Target Cursor by{" "}
            <a
              className="text-link inline-flex min-h-11 items-center"
              href="https://reactbits.dev/animations/target-cursor"
            >
              React Bits
            </a>
          </li>
          <li>
            <a
              className="text-link inline-flex min-h-11 items-center"
              href="https://commons.wikimedia.org/wiki/File:256x256_Dissolve_Noise_Texture.png"
            >
              Grain texture
            </a>{" "}
            by Spamrakuen (CC0)
          </li>
        </ul>
        {musicTracks.length > 0 && (
          <>
            <h3 className="text-body mt-6 font-semibold">Music</h3>
            <ul className="text-body text-ink-dim mt-2 grid gap-1">
              {musicTracks.map((track) => (
                <li key={track.file}>
                  <a className="text-link" href={track.source}>
                    {track.title}
                  </a>
                  {" by "}
                  {track.artist} · {track.licence} · {track.attribution}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
