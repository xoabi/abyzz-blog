import { BeltIndex } from "@/components/reading/belt-index";
import { ExternalStubLink, StubLink } from "@/components/ui/stub-link";
import { getMembers } from "@/lib/members";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import { RecordDate } from "@/components/reading/record-date";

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
          meta: <>{member.tagline} · <RecordDate iso={member.added} /></>,
          action:
            member.id === "001" ? (
              <StubLink href="/about" secondary>
                About
              </StubLink>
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
