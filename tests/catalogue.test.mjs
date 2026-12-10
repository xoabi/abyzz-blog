import assert from "node:assert/strict";
import test from "node:test";
import {
  compareChallenges,
  facetValues,
  filterCatalogue,
} from "../lib/catalogue.ts";

const make = (number, ctf, field = "api") => ({
  slug: "entry-" + number,
  title: "Fixture " + number,
  number,
  ctf,
  field,
  summary: "This summary is not a search field",
  objective: "Catalogue labels",
  vulnerability: "Fixture mismatch",
  date: "2026-06-01",
  draft: false,
  challengeNumber: number,
  tags: [{ name: "sample", slug: "sample" }],
});

test("combined facets search only catalogue metadata and order challenge numbers numerically", () => {
  const fixtures = [
    make(10, "Zephyr"),
    make(2, "Zephyr"),
    make(20, "KPMG", "crypto"),
  ];
  const params = new URLSearchParams({
    event: "Zephyr",
    field: "api",
    tag: "sample",
    q: "catalogue mismatch",
  });
  assert.deepEqual(
    filterCatalogue(fixtures, params)
      .sort(compareChallenges)
      .map(({ number }) => number),
    [2, 10]
  );
  assert.deepEqual(facetValues(fixtures[0], "event"), ["Zephyr"]);
  assert.equal(
    filterCatalogue(fixtures, new URLSearchParams({ q: "search field" }))
      .length,
    0
  );
  assert.equal(
    filterCatalogue(fixtures, new URLSearchParams({ ctf: "KPMG" })).length,
    1
  );
});
