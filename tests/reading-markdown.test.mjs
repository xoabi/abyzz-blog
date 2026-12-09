import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { evaluateReadingMdx, getEntryLayout } from "../lib/reading-mdx.ts";

test("plain Markdown keeps preview line breaks and existing Markdown features", async () => {
  const source = [
    "First line with {braces} and angle < marks >.",
    "Second line.",
    "",
    '![Chart](/_drafts/vault-note/0123456789abcdef.png "obsidian-image:40x20")',
    "",
    "> [!note]- Review notes",
    "> ==Important== information.",
    "",
    "<script>globalThis.alert('test')</script>",
    "",
    "- [x] Review",
    "",
    "| A | B |",
    "| - | - |",
    "| 1 | 2 |",
    "",
    "Reference[^1].",
    "",
    "[^1]: Additional information.",
    "",
    "\x60\x60\x60mermaid",
    "graph LR",
    "\x60\x60\x60",
  ].join("\n");
  const { default: Content } = await evaluateReadingMdx(
    source,
    import.meta.url,
    "md"
  );
  const html = renderToStaticMarkup(createElement(Content));
  assert.match(html, /marks &gt;\.<br\/>\s*Second line/);
  assert.match(html, /<details class="obsidian-callout scoop">\s*<summary>/);
  assert.match(html, /<mark>Important<\/mark>/);
  assert.match(html, /src="\/_drafts\/vault-note\/0123456789abcdef\.png"/);
  assert.match(html, /loading="lazy" width="40" height="20"/);
  assert.match(html, /<table>/);
  assert.match(html, /type="checkbox"/);
  assert.match(html, /language-mermaid/);
  assert.match(html, /fn-1/);
  assert.doesNotMatch(html, /<script/i);
});

test("entry layout ignores heading markers inside code and gates the drop initial", () => {
  assert.deepEqual(
    getEntryLayout(
      "A short first paragraph.\n\n\x60\x60\x60text\n## Example\n\x60\x60\x60"
    ),
    {
      headings: [],
      dropInitial: false,
    }
  );
  const long =
    "A long field note separates every observation with careful context. ".repeat(
      5
    );
  assert.deepEqual(getEntryLayout(long + "\n\n## Context"), {
    headings: [{ id: "context", title: "Context", level: "H2" }],
    dropInitial: true,
  });
  assert.equal(getEntryLayout("0".repeat(600)).dropInitial, false);
});
