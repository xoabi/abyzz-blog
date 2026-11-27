import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

test("content loaders protect drafts and restrict reads to their content directory", async () => {
  const originalCwd = process.cwd();
  const originalEnv = process.env.NODE_ENV;
  const fixture = await mkdtemp(path.join(os.tmpdir(), "blog-content-"));
  try {
    for (const directory of ["archive", "operations"]) {
      await mkdir(path.join(fixture, "content", directory), {
        recursive: true,
      });
      for (const [slug, draft, date] of [
        ["published", false, "2026-09-01"],
        ["older", false, "2026-08-01"],
        ["draft", true, "2026-10-01"],
      ]) {
        await writeFile(
          path.join(fixture, "content", directory, `${slug}.mdx`),
          `---\ntitle: "${slug}"\ndate: "${date}"\ncategory: "Notes"\nsummary: "Test"\nevent: "Test"\ndraft: ${draft}\n---\n\n## Body\n`
        );
      }
    }
    await writeFile(
      path.join(fixture, "content", "outside.mdx"),
      "---\ntitle: Outside\n---\nSecret"
    );
    process.chdir(fixture);
    const archive = await import("../lib/archive.ts");
    const operations = await import("../lib/operations.ts");
    for (const [read, list] of [
      [archive.getArchiveEntryBySlug, archive.getAllArchiveEntries],
      [operations.getOperationBySlug, operations.getAllOperations],
    ]) {
      process.env.NODE_ENV = "production";
      assert.equal(await read("draft"), null);
      assert.equal(await read("missing"), null);
      for (const slug of [
        "../outside",
        "..\\outside",
        "",
        ".",
        "..",
        "bad\0slug",
      ]) {
        assert.equal(await read(slug), null);
      }
      assert.match((await read("published")).source, /## Body/);
      assert.deepEqual(
        (await list()).map((entry) => entry.slug),
        ["published", "older"]
      );
      process.env.NODE_ENV = "development";
      assert.equal((await read("draft")).frontmatter.draft, true);
      assert.deepEqual(
        (await list()).map((entry) => entry.slug),
        ["draft", "published", "older"]
      );
    }
  } finally {
    process.chdir(originalCwd);
    if (originalEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnv;
    await rm(fixture, { recursive: true, force: true });
  }
});
