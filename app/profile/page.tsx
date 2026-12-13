import { createMetadata } from "@/lib/metadata";
import { BeltIndex } from "@/components/reading/belt-index";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalStubLink } from "@/components/ui/stub-link";
import { CopyStub } from "@/components/ui/copy-stub";
import { SocialIcon } from "@/components/ui/social-icon";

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

export default function ProfilePage(): ReactNode {
  const discordId = process.env.DISCORD_USER_ID?.trim();
  const discordUser = "xoabixo";
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
      <header id="profile" data-spine="Profile">
        <p className="caps dossier-label">Lab Member 001</p>
        <h1 className="editorial-title">Abijith Anna</h1>
        <div className="profile-bio reading-measure">
          <p>
            Hey, I&apos;m Abijith, better known as <code>.abyzz</code> /{" "}
            <code>xoabi</code>.
          </p>
          <p>
            I&apos;m an undergrad CSE student. I like investigating stuff,
            whether it&apos;s files, disks, images, or pretty much anything I
            can get my hands on. I also like messing around with software,
            seeing how things work, and occasionally going deeper than I
            probably need to.
          </p>
          <p>
            I enjoy playing CTFs with my *cough*{" "}
            <Link href="/members" className="folio-link" scroll={false}>
              lab members
            </Link>{" "}
            *cough*. I&apos;m a sucker for good design, a cat person, and someone
            who spends way too much time on Twitter and YouTube.
          </p>
          <p>
            I also have opinions on a lot of things. I just don&apos;t bother
            arguing when I know I&apos;m not winning.
          </p>
        </div>
      </header>

      <section className="profile-social" aria-labelledby="elsewhere">
        <h2 id="elsewhere" className="caps dossier-label">
          Elsewhere
        </h2>
        <div className="profile-social-links">
          <ExternalStubLink
            href="https://www.linkedin.com/in/abijith-anna"
            accessibleName="LinkedIn abijith-anna"
            label={
              <>
                <SocialIcon name="linkedin" />
                <span>
                  LinkedIn<span className="social-handle">abijith-anna</span>
                </span>
              </>
            }
          />
          {discordId && /^\d+$/.test(discordId) ? (
            <ExternalStubLink
              href={`https://discord.com/users/${discordId}`}
              accessibleName={`Discord ${discordUser}`}
              label={
                <>
                  <SocialIcon name="discord" />
                  <span>
                    Discord<span className="social-handle">{discordUser}</span>
                  </span>
                </>
              }
            />
          ) : (
            <CopyStub
              value={discordUser}
              label="Discord"
              icon={<SocialIcon name="discord" />}
              accessibleName={`Copy Discord username ${discordUser}`}
            />
          )}
          <ExternalStubLink
            href="https://github.com/xoabi"
            accessibleName="GitHub xoabi"
            label={
              <>
                <SocialIcon name="github" />
                <span>
                  GitHub<span className="social-handle">xoabi</span>
                </span>
              </>
            }
          />
        </div>
      </section>

      <div className="mt-12 grid items-start gap-10 lg:grid-cols-[3fr_2fr]">
        <section
          id="current-work"
          data-spine="Current work"
          className="dossier-sheet scoop"
        >
          <h2 className="caps dossier-label">Current work</h2>
          <dl className="dossier-fields">
            <dt className="caps">Role</dt>
            <dd>Cybersecurity Intern</dd>
            <dt className="caps">Organisation</dt>
            <dd>Cyber Secured India</dd>
          </dl>
          <p className="editorial-lead reading-measure">
            Working across offensive and defensive security research, with a
            focus on OSINT, Linux, digital forensics, and cybersecurity
            methodology.
          </p>
        </section>

        <section id="focus" data-spine="Focus">
          <h2 className="caps dossier-label">Focus</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {focusAreas.map((area) => (
              <li key={area} className="editorial-key scoop">
                {area}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <BeltIndex
        heading="CTF results"
        items={results.map(({ name, organizer, placement }) => ({
          title: name,
          meta: placement + " · " + organizer,
        }))}
      />

      <nav aria-label="Related pages" className="mt-8 flex flex-wrap gap-3">
        <Link href="/experiments" className="editorial-key scoop" scroll={false}>
          Experiments
        </Link>
        <Link href="/projects" className="editorial-key scoop" scroll={false}>
          Gadgets
        </Link>
      </nav>
    </main>
  );
}
