import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { evaluateReadingMdx } from "../lib/reading-mdx.ts";

const fence = "```";

async function renderFence(language, source) {
  const markdown = `${fence}${language}\n${source}\n${fence}`;
  const { default: Content } = await evaluateReadingMdx(
    markdown,
    import.meta.url
  );
  return renderToStaticMarkup(createElement(Content));
}

test("tagged fences are highlighted without changing the code text", async () => {
  const source = 'const label = "<figure>&";\n// Example\nconst count = 12;';
  const rendered = await renderFence("js", source);

  for (const token of ["keyword", "string", "comment", "number"]) {
    assert.match(rendered, new RegExp(`class="hljs-${token}"`));
  }
  const plain = renderToStaticMarkup(
    createElement("pre", null, createElement("code", null, `${source}\n`))
  );
  const withoutHighlight = rendered
    .replace(/<code[^>]*>/, "<code>")
    .replace(/<\/?span\b[^>]*>/g, "");
  assert.equal(withoutHighlight, plain);
});

test("untagged and unknown fences stay readable as plain text", async () => {
  for (const language of ["", "unknown-fixture-language"]) {
    const rendered = await renderFence(language, 'const label = "test";');
    assert.doesNotMatch(rendered, /<span\b/);
    assert.match(rendered, /const label = &quot;test&quot;;/);
  }
});

function luminance(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map((pair) => {
    const channel = Number.parseInt(pair, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("both syntax palettes meet AA against the code-block surface", async () => {
  const css = await readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8"
  );

  for (const selector of [":root", '[data-theme="light"]']) {
    const block = css.split(`${selector} {`)[1].split("}")[0];
    const tokens = Object.fromEntries(
      [...block.matchAll(/--([\w-]+):\s*#(\w{6})/g)].map(([, key, hex]) => [
        key,
        luminance(hex),
      ])
    );
    const colors = [
      "ink",
      "ink-dim",
      "syntax-keyword",
      "syntax-string",
      "syntax-value",
      "syntax-name",
    ];
    for (const token of colors) {
      const [lighter, darker] = [tokens[token], tokens["bg-raised"]].sort(
        (a, b) => b - a
      );
      assert.ok(
        (lighter + 0.05) / (darker + 0.05) >= 4.5,
        `${selector} ${token}`
      );
    }
  }
});
