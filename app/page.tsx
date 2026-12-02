import Link from "next/link";
import { getAllArchiveEntries } from "@/lib/archive";
import { DivergenceMeter } from "@/components/ui/divergence-meter";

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

function Hero() {
  return (
    <section className="folio-hero">
      <div>
        <h1>abyzz</h1>
        <p className="folio-lead">
          Notes on cybersecurity and digital forensics, from research to
          hands-on experiments.
        </p>
        <Link className="stub scoop" href="/archive">
          <span>Read Lab Notes</span>
          <span aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </span>
        </Link>
      </div>
      <aside className="tag-hanger" aria-label="Evidence tag">
        <div className="tag-paper scoop">
          <h2 className="caps">Evidence tag</h2>
          <DivergenceMeter value="1.048596" size="large" />
          <p className="tag-caption">Mode: Worldline</p>
          <p>
            Case: abyzz
            <br />
            Examiner: Abijith Anna
            <br />
            Status: open
          </p>
        </div>
      </aside>
    </section>
  );
}

export default async function HomePage() {
  const entries = await getAllArchiveEntries();
  return (
    <main id="main-content" tabIndex={-1}>
      <OutlineGear />
      <Hero />
      <section className="entry-index">
        <header className="caps">
          <h2>Index of entries</h2>
          <Link href="/archive">Lab Notes</Link>
        </header>
        {entries.length ? (
          <ol>
            {entries.map(({ slug, title, date }, i) => (
              <li key={slug}>
                <Link href={"/archive/" + slug}>
                  <span className="pulley index-number">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <strong>{title}</strong>
                  <span className="leader" />
                  <span className="entry-meta">
                    LN-{String(i + 1).padStart(3, "0")} · {date}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p>No entries logged yet.</p>
        )}
      </section>
    </main>
  );
}
