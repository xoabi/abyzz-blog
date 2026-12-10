import assert from "node:assert/strict";
import test from "node:test";
import { flagSafeMetadata } from "../lib/flags.ts";
import {
  compactWriteupPool,
  dailyWriteups,
  homeWriteups,
  kolkataDaySeed,
  shuffledWriteups,
} from "../lib/home-ledgers.ts";

const entries = [
  ["one", "Synthetic A", "web"],
  ["two", "Synthetic B", "web"],
  ["three", "Synthetic B", "forensics"],
  ["four", "Synthetic A", "crypto"],
  ["five", "Synthetic A", "mobile"],
  ["six", "Synthetic B", "infra"],
].map(([slug, ctf, field]) => ({
  slug,
  title: "Fixture " + slug,
  ctf,
  field,
  date: "2026-06-01",
}));
const slugs = (items) => items.map(({ slug }) => slug).sort();

test("Kolkata day changes at local midnight, not UTC midnight", () => {
  const before = new Date("2026-06-30T18:29:59Z");
  const after = new Date("2026-06-30T18:30:00Z");
  assert.equal(kolkataDaySeed(before), "20260630");
  assert.equal(kolkataDaySeed(after), "20260701");
  const pool = homeWriteups(entries);
  const today = dailyWriteups(pool, after);
  assert.deepEqual(
    today,
    dailyWriteups([...pool].reverse(), new Date("2026-07-01T08:00Z"))
  );
  assert.notDeepEqual(slugs(today), slugs(dailyWriteups(pool, before)));
  assert.equal(new Set(today.map(({ field }) => field)).size, 3);
  assert.equal(new Set(today.map(({ event }) => event)).size, 2);
  assert.equal(dailyWriteups(pool.slice(0, 2), after).length, 2);
  assert.deepEqual(dailyWriteups([], after), []);
});

test("every shuffle changes the set when more than three candidates exist", () => {
  const pool = homeWriteups(entries);
  let selected = dailyWriteups(pool, new Date("2026-06-30T18:30Z"));
  for (const value of [0, 0.1, 0.9, 0.4, 0.3, 0]) {
    const result = shuffledWriteups(pool, selected, value);
    assert.notDeepEqual(slugs(result), slugs(selected));
    assert.equal(result.length, 3);
    selected = result;
  }
  assert.deepEqual(shuffledWriteups(selected, selected, 0.5), selected);
});

test("home pool excludes private bodies, flags, other experiments and production drafts", () => {
  const flag = "DEMO_CTF{example_value}";
  const raw = {
    ...entries[0],
    title: "Example " + flag,
    vulnerability: "invented-answer-57",
    objective: "Filed a catalogue label.",
    body: "Only in the body.",
  };
  const safe = flagSafeMetadata(raw, "Flag: invented-answer-57\n" + flag);
  const input = [
    safe,
    { ...entries[1], draft: true },
    { ...entries[2], ctf: "" },
  ];
  const pool = homeWriteups(input);
  assert.deepEqual(slugs(pool), ["one"]);
  assert.equal(homeWriteups(input, true).length, 2);
  assert.equal(pool[0].vulnerability, "Filed a catalogue label.");
  assert.doesNotMatch(
    JSON.stringify(pool),
    /DEMO_CTF|invented-answer-57|Only in the body|draft/
  );
  const many = homeWriteups(
    Array.from({ length: 100 }, (_, id) => ({
      ...entries[0],
      slug: "fixture-" + id,
      title: "文".repeat(105),
      objective: "字".repeat(120),
    }))
  );
  const compact = compactWriteupPool(many, many.slice(0, 3));
  assert.ok(Buffer.byteLength(JSON.stringify(compact)) <= 4096);
  assert.deepEqual(compact.slice(0, 3), many.slice(0, 3));
  assert.ok(compact.length > 3);
});
