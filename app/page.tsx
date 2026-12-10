import Link from "next/link";
import { getAllNotes } from "@/lib/notes";
import { RecordDate } from "@/components/reading/record-date";
import { EvidenceMeter } from "@/components/ui/evidence-meter";
import { BeltIndex } from "@/components/reading/belt-index";
import { StubLink } from "@/components/ui/stub-link";
import { createMetadata, siteConfig } from "@/lib/metadata";
import {
  catalogWorldline,
  getPublishedMeterRecords,
  METER_RENDER_TIME,
} from "@/lib/meter-catalog";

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
        <h1>abyzz</h1>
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
  const [entries, published] = await Promise.all([
    getAllNotes(),
    getPublishedMeterRecords(),
  ]);
  const worldline = catalogWorldline(
    "/",
    published.map((entry) => entry.sha256)
  );
  return (
    <main id="main-content" tabIndex={-1}>
      <OutlineGear />
      <Hero count={published.length} worldline={worldline} />
      <BeltIndex
        items={entries.map(({ slug, title, date }, index) => ({
          href: "/notes/" + slug,
          title,
          meta: (
            <>
              LN-{String(entries.length - index).padStart(3, "0")} ·{" "}
              <RecordDate iso={date} />
            </>
          ),
        }))}
        trailing={
          <Link href="/notes" prefetch={false} scroll={false}>
            Lab Notes
          </Link>
        }
      />
    </main>
  );
}
