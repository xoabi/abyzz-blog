import { cache } from "react";
import { getAllArchiveEntries } from "./archive";
import { getAllOperations } from "./operations";
import { createHash } from "node:crypto";
import { worldlineFromHash } from "./meter";

export const METER_RENDER_TIME = Date.now();

export function catalogWorldline(scope: string, hashes: string[]): string {
  // Include the route so two empty indexes still have distinct worldlines.
  const digest = createHash("sha256")
    .update(JSON.stringify([scope, [...hashes].sort()]))
    .digest("hex");
  return worldlineFromHash(digest);
}

export const getPublishedMeterRecords = cache(async () => {
  const [notes, experiments] = await Promise.all([
    getAllArchiveEntries(),
    getAllOperations(),
  ]);
  return [...notes, ...experiments].filter((entry) => !entry.draft);
});
