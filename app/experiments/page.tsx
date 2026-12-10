import { getAllExperiments } from "@/lib/experiments";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import { ReadingList } from "@/components/reading/reading-list";
import { numberReadingEntries } from "@/components/reading/reading-format";
import { getExperimentIndex } from "@/lib/experiment-index";
import { Catalogue } from "@/components/reading/catalogue";

export const metadata = createMetadata({
  title: sitePages.experiments.label,
  description: "Challenge writeups, investigations, and technical breakdowns.",
  path: sitePages.experiments.href,
});

export default async function ExperimentsPage() {
  const [experiments, index] = await Promise.all([
    getAllExperiments(),
    getExperimentIndex(true),
  ]);
  return (
    <ReadingList
      entries={numberReadingEntries(
        experiments.filter(({ draft }) => !draft),
        sitePages.experiments.href
      )}
      title={sitePages.experiments.label}
      description="Challenge writeups, investigations, and technical breakdowns."
      path={sitePages.experiments.href}
      index={<Catalogue entries={index} mode="experiments" />}
    />
  );
}
