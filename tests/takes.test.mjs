import assert from "node:assert/strict";
import { access, readFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parseContentMatter } from "../lib/content-matter.mjs";
import { parseTake } from "../lib/takes.ts";

test("take fields validate and draft scaffolding can be incomplete", () => {
  const data = {
    subject: "Invented radio",
    verdict: "Recommended for ordinary use.",
    stance: "alpha",
    released: "2026-01-04",
  };
  assert.deepEqual(parseTake(data), data);
  assert.throws(
    () => parseTake({ ...data, verdict: "x".repeat(141) }),
    /one-line verdict/
  );
  assert.throws(
    () => parseTake({ ...data, verdict: "Two\nlines" }),
    /one-line verdict/
  );
  assert.throws(
    () => parseTake({ ...data, stance: "unknown" }),
    /valid stance/
  );
  assert.throws(
    () => parseTake({ ...data, released: "01/04/2026" }),
    /YYYY-MM-DD/
  );
  assert.deepEqual(parseTake({ stance: "mixed" }, true), {
    subject: "",
    verdict: "",
    stance: "mixed",
  });
});

test("new:entry can scaffold a Take without touching an existing note", async () => {
  const slug = "synthetic-take-" + process.pid;
  const output = fileURLToPath(
    new URL("../content/notes/" + slug + ".mdx", import.meta.url)
  );
  await assert.rejects(access(output), { code: "ENOENT" });
  try {
    execFileSync(process.execPath, [
      "scripts/new-entry.mjs",
      "notes",
      slug,
      "--kind",
      "take",
    ]);
    const { data } = parseContentMatter(await readFile(output, "utf8"));
    assert.equal(data.kind, "take");
    assert.equal(data.stance, "mixed");
    assert.equal(data.draft, true);
    assert.equal(data.subject, "");
    assert.equal(data.verdict, "");
    assert.equal(data.released, "");
  } finally {
    await rm(output, { force: true });
  }
});
