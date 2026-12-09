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
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { evaluateReadingMdx } from "../lib/reading-mdx.ts";
import { importObsidian } from "../scripts/import-obsidian.mjs";
import { parseContentMatter } from "../lib/content-matter.mjs";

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

test("Obsidian notes import as safe, editable drafts", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "abyzz-import-fixture-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const options = Object.fromEntries(
    ["notes", "attachments", "operations", "publicEntries", "report"].map(
      (name) => [name, path.join(root, name)]
    )
  );
  await mkdir(path.join(options.notes, "synthetic", "web"), {
    recursive: true,
  });
  await mkdir(path.join(options.notes, "other"), { recursive: true });
  await mkdir(options.attachments);
  await sharp({
    create: { width: 2000, height: 48, channels: 3, background: "white" },
  })
    .png()
    .toFile(path.join(options.attachments, "picture.png"));
  const first = path.join(options.notes, "synthetic", "web", "Main.md");
  const source = `---
created: 2025-10-04
ctf: Synthetic
tags: [Web, Notes]
difficulty: easy
points: 100
status: ended
---
# Main

[[Other note|Read more]] ![[Other note]] [[Unknown]]

![[picture.png|400]] ![[no-file.png]]

> [!note] Context
> ==Read this== and $x + 1$.

%% this comment disappears %%

<script>console.log("ignored")</script>

<strong onmouseover="demo">literal formatting</strong>

Keep {braces}, angle < brackets > and [invalid](javascript:invalid).

- [x] Review done

| A | B |
|---|---|
| 1 | 2 |

Note[^a]

[^a]: At the end.

\`\`\`dataview
LIST
\`\`\`

\`\`\`mermaid
graph LR
\`\`\`

$$
x^2
$$
`;
  await writeFile(first, source);
  await writeFile(
    path.join(options.notes, "synthetic", "Other note.md"),
    "# Duplicate title\n"
  );
  await writeFile(
    path.join(options.notes, "other", "Same.md"),
    "---\ntitle: Duplicate title\ndate: 2025-11-01\n---\nOther body.\n"
  );
  await writeFile(
    path.join(options.notes, "other", "Review.md"),
    "Review sample@example.test before posting."
  );
  assert.deepEqual(await importObsidian(options), {
    found: 4,
    written: 3,
    unchanged: 0,
    protected: 0,
    flagged: 1,
  });
  const imported = await readdir(options.operations);
  const item = imported.find((name) => /-main-[a-f\d]+\.md$/.test(name));
  const file = path.join(options.operations, item);
  const { data, content } = matter(await readFile(file, "utf8"));
  assert.equal(data.draft, true);
  assert.equal(data.date, "2025-10-04");
  assert.equal(data.field, "web");
  assert.equal(data.points, 100);
  assert.deepEqual(data.tags, ["web", "notes"]);
  assert.match(content, /\[Read more\]\(\/operations\//);
  assert.doesNotMatch(content, /comment disappears|^LIST$/m);
  const report = await readFile(options.report, "utf8");
  assert.match(report, /email address/);
  assert.doesNotMatch(report, /sample@example/);
  assert.match(report, /no-file\.png/);
  const dest = path.join(options.publicEntries, item.slice(0, -3));
  const [image] = await readdir(dest);
  const imageData = await sharp(path.join(dest, image)).metadata();
  assert.equal(imageData.width, 1600);
  assert.equal(imageData.exif, undefined);
  const { default: Content } = await evaluateReadingMdx(
    content,
    import.meta.url,
    "md"
  );
  const html = renderToStaticMarkup(createElement(Content));
  assert.match(html, /width="400"/);
  assert.match(html, /obsidian-callout/);
  assert.match(html, /<mark>Read this<\/mark>/);
  assert.match(html, /<code>x \+ 1<\/code>/);
  assert.match(html, /<table>/);
  assert.match(html, /type="checkbox"/);
  assert.match(html, /language-mermaid/);
  assert.match(html, /fn-a/);
  assert.match(html, /\{braces\}/);
  assert.match(html, /angle &lt; brackets &gt;/);
  assert.doesNotMatch(html, /<script|<strong onmouseover|href="javascript:/i);
  assert.equal((await importObsidian(options)).unchanged, 3);
  await writeFile(first, source + "\nSource update.\n");
  assert.equal((await importObsidian(options)).written, 1);
  const second = matter(await readFile(file, "utf8"));
  assert.equal(second.data.id, data.id);
  await writeFile(
    file,
    matter.stringify(second.content, { ...second.data, edited: true })
  );
  await writeFile(first, source + "\nAnother source update.\n");
  assert.equal((await importObsidian(options)).protected, 1);
  assert.equal(
    (await importObsidian({ ...options, auditOnly: true })).written,
    0
  );
});
