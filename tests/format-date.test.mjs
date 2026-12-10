import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { normalizeIsoDate } from "../lib/format-date.ts";
import { parseContentMatter } from "../lib/content-matter.mjs";

test("unquoted YAML dates normalize to ISO and invalid calendar dates fail", () => {
  const { data } = parseContentMatter("---\ndate: 2026-02-03\n---\nFixture.");
  assert.equal(normalizeIsoDate(data.date), "2026-02-03");
  assert.equal(normalizeIsoDate("2026-02-30"), "");
});

test("display dates have identical day, month and year in three time zones", () => {
  const script =
    'import { formatDate, formatMonthYear, DATE_SEPARATOR } from "./lib/format-date.ts"; ' +
    'console.log(JSON.stringify([formatDate("2024-02-29"), formatDate("2026-01-01T00:00:00Z"), ' +
    'formatMonthYear("2026-01-17"), formatMonthYear("2026-12"), formatDate("invalid"), DATE_SEPARATOR]));';
  for (const TZ of ["Asia/Kolkata", "America/Los_Angeles", "UTC"]) {
    const output = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", script],
      {
        env: { ...process.env, TZ },
        encoding: "utf8",
      }
    );
    assert.deepEqual(
      JSON.parse(output),
      ["29/02/2024", "01/01/2026", "01/2026", "12/2026", "", "/"],
      TZ
    );
  }
});
