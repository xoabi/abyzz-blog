import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import matter from "gray-matter";
import sharp from "sharp";
import { parseContentMatter } from "../lib/content-matter.mjs";
import { importObsidian } from "../scripts/import-obsidian.mjs";
import { attachmentResolver, findVault } from "../scripts/obsidian-vault.mjs";

test("imported frontmatter accepts data engines only", () => {
  assert.throws(
    () =>
      parseContentMatter("---javascript\n({ title: 'Unsupported' })\n---\n"),
    /Only YAML or JSON/
  );
  assert.equal(
    parseContentMatter('---json\n{"title":"Valid"}\n---\n').data.title,
    "Valid"
  );
});

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "abyzz-obsidian-vault-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const vault = path.join(root, "vault");
  const notes = path.join(vault, "example");
  for (const folder of [
    notes,
    path.join(vault, ".obsidian"),
    path.join(vault, "Assets"),
  ])
    await mkdir(folder, { recursive: true });
  const settings = {
    attachmentFolderPath: "Assets",
    newLinkFormat: "shortest",
    useMarkdownLinks: false,
  };
  await writeFile(
    path.join(vault, ".obsidian", "app.json"),
    JSON.stringify(settings)
  );
  return {
    vault,
    settings,
    notes: [notes],
    operations: path.join(root, "content", "_drafts", "experiments"),
    draftAssets: path.join(root, "content", "_drafts", "assets"),
    report: path.join(root, "report.md"),
  };
}

test("reads Obsidian notes and referenced images from a vault without changing it", async (t) => {
  const options = await fixture(t);
  const [notes] = options.notes;
  const file = path.join(notes, "field notes.md");
  const image = path.join(options.vault, "Assets", "Pasted image 20261010.png");
  const source = [
    "---",
    "created: 2026-10-10",
    "event: Museum exhibit",
    "---",
    "# Archive drawer",
    "",
    "First complete sentence. Another sentence.",
    "This is the second line with {braces} and angle < marks >.",
    "",
    "See [[Other|the catalogue]] and ![[Other]].",
    "",
    "![[Pasted image 20261010.png|400]]",
    "",
    "![[Pasted image 20261010.png|Drawer detail]]",
    "",
    "![Photo](../Assets/Pasted%20image%2020261010.png)",
    "",
    "![[absent.png]]",
    "",
    "> [!note]- Note title",
    "> ==Highlight== with $x + 1$.",
    "",
    "| Label | Record |",
    "| --- | --- |",
    "| A | B |",
    "",
    "- [x] Checked",
    "",
    "Reference[^1].",
    "",
    "[^1]: See catalogue.",
    "",
    "\x60\x60\x60text",
    "0".repeat(600),
    "Second line.",
    "\x60\x60\x60",
    "",
    "Password: M0ckFixtureValue",
  ].join("\n");
  await writeFile(file, source);
  await writeFile(path.join(notes, "Other.md"), "Another catalogue record.\n");
  await sharp({
    create: { width: 1800, height: 900, channels: 3, background: "white" },
  })
    .png()
    .toFile(image);
  assert.equal(
    await findVault(notes),
    await import("node:fs/promises").then(({ realpath }) =>
      realpath(options.vault)
    )
  );
  const audit = await importObsidian({ ...options, auditOnly: true });
  assert.deepEqual(audit.settings, options.settings);
  assert.equal(audit.found, 2);
  assert.equal(audit.written, 0);
  assert.deepEqual(audit.failures, []);
  assert.match(audit.report, /4 → 3/);
  assert.match(audit.report, /absent\.png · missing/);
  assert.match(audit.report, /password/);
  assert.doesNotMatch(audit.report, /M0ck/);

  const result = await importObsidian(options);
  assert.equal(result.written, 2);
  assert.equal(result.images, 1);
  const slug = (await readdir(options.operations))
    .find((file) => file.includes("-field-notes-"))
    .slice(0, -3);
  const draft = path.join(options.operations, slug + ".md");
  const { data, content } = parseContentMatter(await readFile(draft, "utf8"));
  assert.equal(data.title, "field notes");
  assert.equal(data.challenge, "Archive drawer");
  assert.equal(data.summary, "Museum exhibit writeup, misc");
  assert.equal(data.draft, true);
  assert.match(content, /Another sentence\.\nThis is the second line/);
  assert.match(content, /obsidian-image:400x200/);
  assert.match(content, /\[Drawer detail\]/);
  assert.match(content, /image not found: absent\.png/);
  assert.match(content, /\[the catalogue\]\(\/experiments\/vault-/);
  assert.match(content, /Password: \[REDACTED\]/);
  assert.match(content, /\n0{600}\nSecond line\./);
  const asset = path.join(
    options.draftAssets,
    slug,
    (await readdir(path.join(options.draftAssets, slug)))[0]
  );
  const metadata = await sharp(asset).metadata();
  assert.equal(metadata.width, 1600);
  assert.equal(metadata.exif, undefined);
  assert.equal(await readFile(file, "utf8"), source);
  assert.equal((await importObsidian(options)).unchanged, 2);
  await writeFile(draft, matter.stringify(content, { ...data, edited: true }));
  await writeFile(file, source + "\nNew source sentence.");
  assert.equal((await importObsidian(options)).protected, 1);
});

test("asset resolution prefers exact paths and reports duplicate short names", async (t) => {
  const options = await fixture(t);
  for (const folder of ["corner-a", "corner-b"]) {
    await mkdir(path.join(options.vault, folder));
    await writeFile(path.join(options.vault, folder, "Sketch.png"), "");
  }
  const resolve = await attachmentResolver(options.vault, options.settings);
  const note = path.join(options.notes[0], "test.md");
  assert.equal(resolve(note, "sketch.PNG", false).status, "ambiguous");
  assert.equal(resolve(note, "corner-a/Sketch.png", false).status, "found");
  assert.equal(resolve(note, "../../Sketch.png", true).status, "ambiguous");
  await writeFile(path.join(options.vault, "Assets", "Sketch.png"), "");
  const preferred = await attachmentResolver(options.vault, options.settings);
  assert.equal(
    preferred(note, "sketch.PNG", false).files[0],
    path.join(options.vault, "Assets", "Sketch.png")
  );
});
