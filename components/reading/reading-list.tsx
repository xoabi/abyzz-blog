import { EvidenceMeter } from "@/components/ui/evidence-meter";
import { BeltIndex } from "./belt-index";
import {
  catalogWorldline,
  getPublishedMeterRecords,
  METER_RENDER_TIME,
} from "@/lib/meter-catalog";
import type { ReadingPath, ReadingRecord } from "./reading-format";
import type { ReactNode } from "react";

export async function ReadingList({
  entries,
  title,
  description,
  path,
  index,
}: {
  entries: ReadingRecord[];
  title: string;
  description?: string;
  path?: ReadingPath;
  index?: ReactNode;
}) {
  const count = (await getPublishedMeterRecords()).length;
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
      <header className="catalog-header">
        <div>
          <h1 className="editorial-title">{title}</h1>
          {description && (
            <p className="editorial-lead reading-measure">{description}</p>
          )}
        </div>
        <EvidenceMeter
          worldline={catalogWorldline(
            path ?? title,
            entries.map((entry) => entry.sha256)
          )}
          count={count}
          builtAt={METER_RENDER_TIME}
        />
      </header>
      {index ?? (
        <BeltIndex
          items={entries.map((entry) => ({
            id: (path ? "" : entry.path.slice(1) + "-") + "log-" + entry.number,
            title: entry.title,
            href: entry.path + "/" + encodeURIComponent(entry.slug),
            meta: (
              <>
                {entry.path === "/archive" ? "LN-" : "EX-"}
                {String(entry.number).padStart(3, "0")} ·{" "}
                <time dateTime={entry.date}>{entry.date}</time>
                {entry.draft && " · Draft"}
              </>
            ),
          }))}
        />
      )}
    </main>
  );
}
