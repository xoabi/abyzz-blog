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
import { auditHome, verifyHomeLedgers } from "./home-ledgers.mjs";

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
const takePrefix = "synthetic-" + namespace + "-";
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
ctf: KPMG CTF '26
title: Demo braces DEMO_CTF{example_value}
field: web
tags: [base64]
objective: Bright catalogue specimen
summary: Bright catalogue specimen DEMO_CTF{example_value} and invented-answer-726.
---
# Demo braces

Category: web
Vulnerability: Bright catalogue specimen DEMO_CTF{example_value}.
Flag: invented-answer-726

Literal syntax {sample} and comparison 1 < 2 > 0.

> [!note] Test callout
> ==Marked== sample.

\`\`\`text
hello world
\`\`\`
`
  );
  const tags = [
    "idor",
    "ssrf",
    "sqli",
    "xss",
    "jwt",
    "graphql",
    "cron",
    "base64",
    "xor",
    "hashing",
    "pcap",
    "android",
  ];
  for (let number = 1; number <= 26; number++) {
    await writeFile(
      path.join(source, "Example " + number + ".md"),
      `---
ctf: ${number <= 19 ? "KPMG CTF '26" : "Zephyr CTF '26"}
field: ${number % 2 ? "crypto" : "forensics"}
challengeNumber: ${number}
title: Sample ${number} crypto ${number}
tags: [${tags[number % tags.length]}]
difficulty: easy
---
# Sample ${number}

A sample observation.
`
    );
  }
  await writeFile(
    path.join(source, "Other.md"),
    "Catalogue maintenance observation.\n"
  );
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
  assert.equal(result.written, 29);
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
  for (const [name, fields] of [
    ["note", { kind: "note" }],
    [
      "alpha",
      {
        kind: "take",
        subject: "Invented radio",
        verdict: "Good for reading labels.",
        stance: "alpha",
        released: "2026-01-04",
      },
    ],
    [
      "beta",
      {
        kind: "take",
        subject: "Invented lamp",
        verdict: "Skip this one.",
        stance: "beta",
      },
    ],
    [
      "mixed",
      {
        kind: "take",
        subject: "Invented stand",
        verdict: "Useful in a few cases.",
        stance: "mixed",
      },
    ],
  ]) {
    const file = path.join(
      process.cwd(),
      "content",
      "notes",
      takePrefix + name + ".mdx"
    );
    await writeFile(
      file,
      matter.stringify(
        "An invented body text marker that belongs only in the opened entry.\n",
        {
          ...fields,
          title: "Synthetic " + name,
          date: name === "note" ? "2026-06-01" : "2026-06-02",
          category: "Lab Notes",
          summary: "Test fixture.",
          tags: ["catalogue"],
          draft: false,
        }
      ),
      { flag: "wx" }
    );
    files.push(file);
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
  const chip = layout
    .getByRole("group", { name: "Field", exact: true })
    .getByRole("button", { name: /^web / });
  assert.equal(await count.count(), 0);
  const kpmg = page.locator("#event-kpmg-ctf-26");
  const zephyr = page.locator("#event-zephyr-ctf-26");
  assert.equal(await kpmg.locator(".entry-index li").count(), 20);
  assert.equal(await zephyr.locator(".entry-index li").count(), 7);
  assert.equal(await page.locator("#other-experiments").count(), 1);
  await page.getByText("More tags", { exact: true }).click();
  assert.equal(
    await page.locator(".catalogue-disclosure").getAttribute("open"),
    ""
  );
  await kpmg.locator("summary").click();
  assert.equal(await kpmg.getAttribute("open"), null);
  await kpmg.locator("summary").click();
  await chip.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL("**/experiments?field=web");
  await page.waitForFunction(
    () =>
      document.querySelector(".experiment-filters [role=status]")
        ?.textContent === "1 of 28 writeups"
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
  assert.equal(await count.textContent(), "1 of 28 writeups");
  const filtered = await page.request.get(page.url());
  assert.match(filtered.headers()["x-robots-tag"], /noindex/);
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute("href"),
    origin + "/experiments"
  );
  await search.fill("absent");
  await page.getByText("No entries match.").waitFor();
  await page.getByRole("button", { name: "Clear all" }).click();
  await page.getByRole("button", { name: /^Zephyr CTF '26 / }).click();
  await page.waitForURL(
    (url) => url.searchParams.get("event") === "Zephyr CTF '26"
  );
  await page.waitForFunction(
    () =>
      document.querySelector(".experiment-filters [role=status]")
        ?.textContent === "7 of 28 writeups"
  );
  await page.getByRole("button", { name: "Clear all" }).click();
  await search.fill("bright catalogue");
  await page.getByRole("link", { name: /Demo braces/ }).click();
  await page.locator(".obsidian-callout mark").getByText("Marked").waitFor();
  await page.getByRole("button", { name: /copy/i }).first().waitFor();
  assert.match(
    await page.locator("[data-entry-prose]").textContent(),
    /\{sample\}/
  );
  assert.match(
    await page.locator("[data-entry-prose]").textContent(),
    /invented-answer-726/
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
  assert.equal((await index.json()).length, 28);
  const sitemap = await (
    await page.request.get(origin + "/sitemap.xml")
  ).text();
  assert.doesNotMatch(sitemap, /DEMO_CTF|invented-answer-726/);
  assert.ok(sitemap.includes("/notes/" + takePrefix + "alpha"));
  const hidden = await page.request.get(origin + "/experiments/" + hiddenSlug);
  assert.equal(hidden.status(), 404);
  await page.goto(origin + "/notes");
  const notesFilters = page.getByRole("region", { name: "Filter Lab Notes" });
  await notesFilters.getByRole("button", { name: /^Takes / }).click();
  await page.waitForURL("**/notes?kind=take");
  assert.equal(await page.locator(".entry-index .stance-stamp").count(), 3);
  await page.reload();
  await page.getByRole("link", { name: /Invented radio/ }).click();
  const verdict = page.getByRole("region", { name: "Take verdict" });
  await verdict.getByText("Alpha", { exact: true }).waitFor();
  await verdict.getByText("Good for reading labels.").waitFor();
  assert.equal(await verdict.locator("time").textContent(), "04/01/2026");
  assert.equal(
    await verdict.locator("time").getAttribute("datetime"),
    "2026-01-04"
  );
  const notesIndex = await page.request.get(origin + "/notes/index.json");
  const take = (await notesIndex.json()).find(
    ({ slug }) => slug === takePrefix + "alpha"
  );
  assert.equal(take.kind, "take");
  assert.equal(take.verdict, "Good for reading labels.");
  assert.doesNotMatch(await notesIndex.text(), /invented body text marker/);
  for (const route of [
    "/",
    "/notes",
    "/experiments",
    "/about",
    "/members",
    "/projects",
    "/projects/hybridscope",
    "/notes/" + takePrefix + "alpha",
  ]) {
    await page.goto(origin + route);
    assert.doesNotMatch(
      await page.locator("main:visible").innerText(),
      /\b\d{4}-\d{2}-\d{2}\b/,
      route + " visible dates"
    );
  }
  for (const [old, current] of [
    ["/archive", "/notes"],
    ["/operations", "/experiments"],
    ["/archive/" + takePrefix + "alpha", "/notes/" + takePrefix + "alpha"],
    ["/operations/" + hiddenSlug, "/experiments/" + hiddenSlug],
  ]) {
    const response = await page.request.get(origin + old, { maxRedirects: 0 });
    assert.equal(response.status(), 308);
    assert.equal(response.headers().location, current);
  }
  console.log(
    "PASS two synthetic events with 20 and 7 entries, grouping, keyboard filtering, search, flag-safe metadata and draft exclusion"
  );
  await page.close();
  await verifyHomeLedgers(browser, origin, hiddenSlug);
  await browser.close();
  browser = undefined;
  if (process.env.PHASE12_LIGHTHOUSE_CLI)
    await auditHome(origin, root, process.env.PHASE12_LIGHTHOUSE_CLI);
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
