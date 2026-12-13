import { getNoteIndex } from "@/lib/note-index";
import { getAllExperiments } from "@/lib/experiments";
import { RecordDate } from "@/components/reading/record-date";
import { HomeExperiments } from "@/components/reading/home-experiments";
import { StanceStamp } from "@/components/reading/stance-stamp";
import { EvidenceMeter } from "@/components/ui/evidence-meter";
import { BeltIndex } from "@/components/reading/belt-index";
import { StubLink } from "@/components/ui/stub-link";
import { createMetadata, siteConfig } from "@/lib/metadata";
import {
  compactWriteupPool,
  dailyWriteups,
  homeWriteups,
} from "@/lib/home-ledgers";
import { FLAG_SHAPE, scrubFlags } from "@/lib/flags";
import {
  catalogWorldline,
  getPublishedMeterRecords,
  METER_RENDER_TIME,
} from "@/lib/meter-catalog";

export const revalidate = 3600;

export const metadata = {
  ...createMetadata({
    description: siteConfig.description,
    path: "/",
  }),
  title: { absolute: siteConfig.name },
};

function OutlineGear() {
  const teeth = 26;
  const points = Array.from({ length: teeth }, (_, i) =>
    (
      [
        [-0.36, 218],
        [-0.2, 250],
        [0.2, 250],
        [0.36, 218],
      ] as const
    )
      .map(([offset, r]) => {
        const angle = ((i + offset) * 2 * Math.PI) / teeth;
        return [280 + r * Math.cos(angle), 280 + r * Math.sin(angle)]
          .map((n) => n.toFixed(1))
          .join(",");
      })
      .join(" ")
  ).join(" ");
  return (
    <svg
      className="outline-gear"
      viewBox="0 0 560 560"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polygon points={points} />
      <circle
        cx="280"
        cy="280"
        r="150"
        strokeWidth="1.5"
        strokeDasharray="3 7"
      />
      <circle cx="280" cy="280" r="40" />
    </svg>
  );
}

function Hero({ count, worldline }: { count: number; worldline: string }) {
  return (
    <section className="folio-hero">
      <div>
        <h1 aria-label="abyzz">
          <span className="word-scan" aria-hidden="true">
            abyzz
            <span className="scan-window">
              <span className="scan-beam" />
            </span>
          </span>
        </h1>
        <p className="folio-lead">
          Notes on cybersecurity and digital forensics, from research to
          hands-on experiments.
        </p>
        <StubLink href="/notes">Read Lab Notes</StubLink>
      </div>
      <aside className="tag-hanger" aria-label="Evidence tag">
        <EvidenceMeter
          count={count}
          worldline={worldline}
          builtAt={METER_RENDER_TIME}
          home
        />
      </aside>
    </section>
  );
}

export default async function HomePage() {
  const local = process.env.NODE_ENV === "development";
  const [notes, experiments, published] = await Promise.all([
    getNoteIndex(local),
    getAllExperiments(),
    getPublishedMeterRecords(),
  ]);
  const latest = notes.filter(({ slug }) => !FLAG_SHAPE.test(slug)).slice(0, 3);
  const candidates = homeWriteups(experiments, local);
  const daily = dailyWriteups(candidates, new Date());
  const worldline = catalogWorldline(
    "/",
    published.map((entry) => entry.sha256)
  );
  return (
    <main id="main-content" tabIndex={-1}>
      <OutlineGear />
      <Hero count={published.length} worldline={worldline} />
      {latest.length > 0 && (
        <BeltIndex
          heading="Latest notes"
          className="home-ledger"
          trailing={
            <div className="home-ledger-actions">
              <StubLink href="/notes" secondary>
                All notes
              </StubLink>
            </div>
          }
          items={latest.map(
            ({ slug, title, subject, stance, kind, date, draft }) => ({
              href: "/notes/" + encodeURIComponent(slug),
              prefetch: false,
              title: scrubFlags(title),
              summary: kind === "take" && subject ? scrubFlags(subject) : "",
              meta: (
                <>
                  <span className="home-row-chips">
                    <span className="take-mark scoop">
                      {kind === "take" ? "Take" : "Note"}
                    </span>
                    {kind === "take" && stance && (
                      <StanceStamp stance={stance} />
                    )}
                  </span>
                  <RecordDate iso={date} draft={draft} />
                </>
              ),
            })
          )}
        />
      )}
      {daily.length > 0 && (
        <HomeExperiments
          pool={compactWriteupPool(candidates, daily)}
          initial={daily.map(({ slug }) => slug)}
        />
      )}
      {!latest.length && !daily.length && (
        <p className="editorial-lead">Nothing logged yet.</p>
      )}
    </main>
  );
}
