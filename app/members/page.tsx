import Link from "next/link";
import { BeltIndex } from "@/components/reading/belt-index";
import { ExternalStubLink, StubLabel } from "@/components/ui/stub-link";
import { getMembers } from "@/lib/members";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";

export const metadata = createMetadata({
  title: sitePages.members.label,
  path: sitePages.members.href,
  description: "People whose work I read.",
});

export default async function MembersPage() {
  const members = await getMembers();
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
      <header>
        <h1 className="editorial-title">Lab Members</h1>
        <p className="editorial-lead reading-measure">
          People whose work I read.
        </p>
      </header>
      <BeltIndex
        heading="Member index"
        items={members.map((member) => ({
          id: "member-" + member.id,
          title: member.name,
          ordinal: member.id,
          meta: member.tagline,
          action:
            member.id === "001" ? (
              <Link
                className="stub stub-secondary scoop"
                href="/about"
                scroll={false}
              >
                <StubLabel>About</StubLabel>
              </Link>
            ) : (
              <ExternalStubLink
                href={member.blog ?? member.url}
                label="Visit"
                accessibleName={"Visit " + member.name}
              />
            ),
        }))}
      />
    </main>
  );
}
