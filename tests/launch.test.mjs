import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import matter from "gray-matter";
import { resolveSiteOrigin } from "../lib/site-origin.ts";

test("requires a configured site origin for production builds", () => {
  assert.equal(resolveSiteOrigin(undefined), "http://localhost:3000");
  assert.equal(
    resolveSiteOrigin(" https://journal.test/ ", true),
    "https://journal.test"
  );
  for (const value of [
    undefined,
    "",
    "https://example.com",
    "https://www.example.com",
    "file:///tmp",
    "https://journal.test/posts",
    "https://a:b@journal.test",
  ]) {
    assert.throws(() => resolveSiteOrigin(value, true), /NEXT_PUBLIC_SITE_URL/);
  }
});

test("entry generator writes draft frontmatter and refuses to replace an entry", async (t) => {
  const id = randomUUID();
  const title = "Stage G fixture " + id;
  for (const [field, prefix] of [
    ["archive", "LN"],
    ["operations", "EX"],
  ]) {
    const output = new URL(
      `../content/${field}/stage-g-fixture-${id}.mdx`,
      import.meta.url
    );
    const run = () =>
      spawnSync(
        process.execPath,
        [
          fileURLToPath(new URL("../scripts/new-entry.mjs", import.meta.url)),
          field,
          title,
        ],
        {
          encoding: "utf8",
        }
      );
    const created = run();
    assert.equal(created.status, 0, created.stderr);
    t.after(() => unlink(output));
    const source = await readFile(output, "utf8");
    const { data } = matter(source);
    assert.equal(data.id, prefix + "-stage-g-fixture-" + id);
    assert.equal(data.title, title);
    assert.equal(data.draft, true);
    assert.match(data.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(data.revisions, ["A"]);
    assert.deepEqual(data.tags, []);
    const duplicate = run();
    assert.equal(duplicate.status, 1);
    assert.match(duplicate.stderr, /already exists/);
    assert.equal(await readFile(output, "utf8"), source);
  }
});
