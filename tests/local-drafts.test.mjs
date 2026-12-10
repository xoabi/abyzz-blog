import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { parseContentMatter } from "../lib/content-matter.mjs";
import { assertProductionDraftIsolation } from "../scripts/draft-guard.mjs";
import { moveLocalEntry } from "../scripts/local-entry.mjs";

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "abyzz-local-drafts-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const slug = "vault-exhibit";
  const file = "0123456789abcdef.png";
  const draft = path.join(
    root,
    "content",
    "_drafts",
    "experiments",
    slug + ".md"
  );
  const asset = path.join(root, "content", "_drafts", "assets", slug, file);
  const entry = path.join(root, "content", "experiments", slug + ".md");
  await mkdir(path.dirname(draft), { recursive: true });
  await mkdir(path.dirname(asset), { recursive: true });
  await writeFile(asset, "synthetic");
  const text =
    "---\ntitle: Exhibit\nstatus: ended\ndraft: true\n---\n" +
    "![Diagram](/_drafts/" +
    slug +
    "/" +
    file +
    ' "obsidian-image:20x10")\n';
  await writeFile(draft, text);
  return { root, slug, draft, entry, asset, text, file };
}

test("production guard refuses public draft media and published references to local assets", async (t) => {
  const { root, entry, text } = await fixture(t);
  assert.doesNotThrow(() => assertProductionDraftIsolation(root));
  const publicDrafts = path.join(root, "public", "_drafts");
  await mkdir(publicDrafts, { recursive: true });
  const exposed = path.join(publicDrafts, "private.txt");
  await writeFile(exposed, "test");
  assert.throws(() => assertProductionDraftIsolation(root), /production build/);
  await rm(exposed);
  await mkdir(path.dirname(entry), { recursive: true });
  await writeFile(entry, text.replace("draft: true", "draft: false"));
  assert.throws(() => assertProductionDraftIsolation(root), /production build/);
  await rm(entry);
  await mkdir(path.join(root, "app"));
  await writeFile(
    path.join(root, "app", "preview.ts"),
    'import entry from "@/content/_drafts/experiments/vault-exhibit.md";\n'
  );
  assert.throws(() => assertProductionDraftIsolation(root), /production build/);
});

test("publish refuses credentials, then moves clean Markdown and its referenced media in both directions", async (t) => {
  const { root, slug, draft, entry, asset, text, file } = await fixture(t);
  const settings = {
    root,
    slug,
    publish: true,
    now: new Date("2026-10-31T12:00Z"),
  };
  await writeFile(
    draft,
    text + "\nAuthorization: Bearer MockFixtureCredentialABC\n"
  );
  await assert.rejects(
    moveLocalEntry(settings),
    /Authorization header at line/
  );
  await assert.rejects(readFile(entry), { code: "ENOENT" });
  await writeFile(draft, text);
  assert.deepEqual(await moveLocalEntry(settings), [
    "content/experiments/" + slug + ".md",
    "public/entries/" + slug + "/" + file,
  ]);
  const { data, content } = parseContentMatter(await readFile(entry, "utf8"));
  assert.equal(data.draft, false);
  assert.equal(data.published, "2026-10-31");
  assert.match(content, /\/entries\/vault-exhibit\/0123456789abcdef\.png/);
  await assert.rejects(readFile(draft), { code: "ENOENT" });
  await assert.rejects(readFile(asset), { code: "ENOENT" });
  assert.doesNotThrow(() => assertProductionDraftIsolation(root));
  await moveLocalEntry({ root, slug, publish: false });
  assert.match(await readFile(draft, "utf8"), /draft: true/);
  assert.equal(await readFile(asset, "utf8"), "synthetic");
  await assert.rejects(readFile(entry), { code: "ENOENT" });
});
