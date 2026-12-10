import { getAllExperiments } from "@/lib/experiments";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import { ReadingList } from "@/components/reading/reading-list";
import { numberReadingEntries } from "@/components/reading/reading-format";
import type { ReactNode } from "react";
import { getExperimentIndex } from "@/lib/experiment-index";
import { ExperimentFilters } from "@/components/reading/experiment-filters";
import { BeltIndex } from "@/components/reading/belt-index";
import { RecordDate } from "@/components/reading/record-date";

export const metadata: Metadata = createMetadata({
  title: sitePages.experiments.label,
  description:
    "Selected CTF writeups, security challenges, investigations, and technical breakdowns by .abyzz.",
  path: sitePages.experiments.href,
});

export default async function OperationsPage(): Promise<ReactNode> {
  const [operations, index] = await Promise.all([
    getAllExperiments(),
    getExperimentIndex(),
  ]);
  const drafts = operations.filter(({ draft }) => draft);

  return (
    <ReadingList
      entries={numberReadingEntries(
        operations.filter(({ draft }) => !draft),
        sitePages.experiments.href
      )}
      title={sitePages.experiments.label}
      description="Challenge writeups, investigations, and technical breakdowns."
      path={sitePages.experiments.href}
      index={
        <>
          <ExperimentFilters entries={index} />
          {drafts.length > 0 && (
            <BeltIndex
              heading="Local drafts"
              items={drafts.map(({ slug, title, date, summary }) => ({
                href: "/experiments/" + encodeURIComponent(slug),
                title,
                summary,
                meta: (
                  <>
                    <RecordDate iso={date} draft />
                  </>
                ),
              }))}
            />
          )}
        </>
      }
    />
  );
}
