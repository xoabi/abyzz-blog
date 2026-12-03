import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getArchiveEntryBySlug } from "../lib/archive.ts";
import { LAUNCH_DATE } from "../lib/config.ts";
import {
  formatLabTime,
  formatLog,
  worldlineFromHash,
  nextMeterMode,
} from "../lib/meter.ts";
import { alignScrambleStart } from "../lib/scramble-display.ts";

test("worldline uses the low bit of byte zero and the next six bytes modulo ten", () => {
  assert.equal(
    worldlineFromHash("ff0102fe640a09" + "00".repeat(25)),
    "1.124009"
  );
  assert.equal(
    worldlineFromHash("fe0102fe640a09" + "00".repeat(25)),
    "0.124009"
  );
});

test("entry hash covers the full source file, including frontmatter", async () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    const raw = await readFile(
      new URL("../content/archive/example-note.mdx", import.meta.url)
    );
    const entry = await getArchiveEntryBySlug("example-note");
    assert.equal(entry.sha256, createHash("sha256").update(raw).digest("hex"));
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

test("Log shows the full count and rolls over at the launch timezone's midnight", () => {
  const launch = Date.parse(LAUNCH_DATE);
  assert.equal(formatLog(0, launch - 1, LAUNCH_DATE), "0.000000");
  assert.equal(formatLog(12, launch + 86_399_999, LAUNCH_DATE), "12.000000");
  assert.equal(formatLog(12, launch + 86_400_000, LAUNCH_DATE), "12.000001");
});

test("Lab time uses IST and handles the midnight rollover", () => {
  assert.equal(formatLabTime(Date.parse("2026-08-28T18:29:59Z")), "23.5959");
  assert.equal(formatLabTime(Date.parse("2026-08-28T18:30:00Z")), "00.0000");
});

test("a scramble from the lab clock retains exactly one decimal tube", () => {
  assert.equal(alignScrambleStart("1.234567", "23.5959"), "2.359590");
});

test("every mode change starts a new scramble, with a live destination only when entering Lab time", () => {
  const worldline = nextMeterMode("Log", 0);
  const clock = nextMeterMode(worldline.mode, worldline.sequence);
  const log = nextMeterMode(clock.mode, clock.sequence);
  assert.deepEqual(
    [worldline, clock, log],
    [
      { mode: "Worldline", sequence: 1, clockRolling: false },
      { mode: "Lab time", sequence: 2, clockRolling: true },
      { mode: "Log", sequence: 3, clockRolling: false },
    ]
  );
});
