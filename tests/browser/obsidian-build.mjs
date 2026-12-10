import assert from "node:assert/strict";
import { spawn } from "node:child_process";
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
import { setTimeout as delay } from "node:timers/promises";
import { once } from "node:events";
import matter from "gray-matter";
import { chromium } from "playwright";
import { importObsidian } from "../../scripts/import-obsidian.mjs";

const root = await mkdtemp(path.join(tmpdir(), "abyzz-obsidian-build-"));
const origin = "http://127.0.0.1:4388";
const env = { ...process.env, NEXT_PUBLIC_SITE_URL: origin };
const operations = path.join(process.cwd(), "content", "experiments");
const label = "QA " + Date.now().toString(36);
const namespace = label.toLowerCase().replace(" ", "-");
const prefix = "vault-" + namespace + "-";
const notes = path.join(root, "notes");
const source = path.join(notes, namespace);
const files = [];
let server;
let browser;
let hiddenSlug;

function next(...args) {
  return spawn(process.execPath, ["node_modules/next/dist/bin/next", ...args], {
    env,
    stdio: "inherit",
  });
}

try {
  await mkdir(source, { recursive: true });
  await mkdir(path.join(notes, ".obsidian"));
  await writeFile(path.join(notes, ".obsidian", "app.json"), "{}");
  await writeFile(
    path.join(source, "Main.md"),
    `---
ctf: ${label}
title: Demo braces DEMO_CTF{example_value}
field: web
tags: [synthetic]
summary: Bright catalogue specimen DEMO_CTF{example_value} and invented-answer-726.
---
# Demo braces

Flag: invented-answer-726

Literal syntax {sample} and comparison 1 < 2 > 0.

> [!note] Test callout
> ==Marked== sample.

\`\`\`text
hello world
\`\`\`
`
  );
  for (let number = 1; number <= 31; number++) {
    await writeFile(
      path.join(source, "Example " + number + ".md"),
      `---
ctf: ${label}
field: crypto
---
# Sample ${number}

A sample observation.
`
    );
  }
  await writeFile(
    path.join(source, "Hidden draft.md"),
    `---
ctf: ${label}
field: misc
---
# Hidden fixture
`
  );
  const result = await importObsidian({
    vault: notes,
    notes: [source],
    operations,
    draftAssets: path.join(root, "assets"),
    report: path.join(root, "report.md"),
  });
  assert.equal(result.written, 33);
  for (const name of (await readdir(operations)).filter((entry) =>
    entry.startsWith(prefix)
  )) {
    const file = path.join(operations, name);
    files.push(file);
    if (name.includes("-hidden-draft-")) {
      hiddenSlug = name.slice(0, -3);
      continue;
    }
    const { content, data } = matter(await readFile(file, "utf8"));
    await writeFile(file, matter.stringify(content, { ...data, draft: false }));
  }
  const [buildCode] = await once(next("build"), "exit");
  assert.equal(buildCode, 0);
  server = next("start", "--port", "4388");
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(origin + "/experiments").catch(() => null);
    if (response?.ok) break;
    assert.ok(
      attempt < 75 && server.exitCode === null,
      "production server starts"
    );
    await delay(500);
  }
  browser = await chromium.launch({
    channel: process.env.PHASE12_BROWSER || undefined,
    executablePath: process.env.PHASE12_EXECUTABLE || undefined,
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(origin + "/experiments");
  assert.doesNotMatch(await page.content(), /DEMO_CTF|invented-answer-726/);
  const layout = page.getByRole("region", { name: "Filter experiments" });
  const count = layout.getByRole("status");
  const chip = layout.getByRole("button", { name: "web", exact: true });
  assert.match(await count.textContent(), /32 results/);
  await page.getByRole("button", { name: "Show more" }).click();
  assert.equal(await page.locator(".entry-index li").count(), 32);
  await chip.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL("**/experiments?field=web");
  await page.waitForFunction(
    () =>
      document.querySelector(".experiment-filters [role=status]")
        ?.textContent === "1 result"
  );
  assert.equal(await chip.getAttribute("aria-pressed"), "true");
  const search = layout.getByRole("searchbox");
  await search.fill("bright catalogue");
  await page.waitForURL(
    (url) =>
      url.searchParams.has("q") &&
      url.searchParams.get("q") === "bright catalogue"
  );
  await page.reload();
  assert.equal(await search.inputValue(), "bright catalogue");
  assert.equal(await count.textContent(), "1 result");
  await search.fill("absent");
  await page.getByText("No entries match.").waitFor();
  await search.fill("synthetic");
  await page.getByRole("link", { name: /Demo braces/ }).click();
  await page.locator(".obsidian-callout mark").getByText("Marked").waitFor();
  await page.getByRole("button", { name: /copy/i }).first().waitFor();
  assert.match(
    await page.locator("[data-entry-prose]").textContent(),
    /\{sample\}/
  );
  for (const selector of [
    'meta[name="description"]',
    'meta[property="og:description"]',
  ]) {
    assert.doesNotMatch(
      await page.locator(selector).getAttribute("content"),
      /DEMO_CTF|invented-answer-726/
    );
  }
  const index = await page.request.get(origin + "/experiments/index.json");
  assert.doesNotMatch(await index.text(), /DEMO_CTF|invented-answer-726/);
  assert.equal(index.headers()["x-robots-tag"], "noindex");
  assert.equal((await index.json()).length, 32);
  assert.doesNotMatch(
    await (await page.request.get(origin + "/sitemap.xml")).text(),
    /DEMO_CTF|invented-answer-726/
  );
  const hidden = await page.request.get(origin + "/experiments/" + hiddenSlug);
  assert.equal(hidden.status(), 404);
  console.log(
    "PASS in-place production build of synthetic Markdown, filter keyboard, search, URL, pagination and draft exclusion"
  );
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
  await Promise.all(files.map((file) => rm(file, { force: true })));
  await rm(root, { recursive: true, force: true });
}
