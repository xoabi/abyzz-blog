import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import sharp from "sharp";
import { importObsidian } from "../../scripts/import-obsidian.mjs";
import { browserArtifacts } from "./artifacts.mjs";

const root = await mkdtemp(path.join(tmpdir(), "abyzz-entry-draft-fixture-"));
const artifacts = browserArtifacts("entry-drafts");
const folder = "fixture" + Date.now().toString(36);
const vault = path.join(root, "vault");
const notes = path.join(vault, folder);
const local = path.join(root, "draft-fixtures");
const operations = path.join(local, "experiments");
const assets = path.join(local, "assets");
const fixtures = [];
const binary = "01".repeat(300);
const long =
  "The museum catalogue records an observation about the paper labels and the equipment found beside them. ".repeat(
    6
  );
const executablePath = process.env.PHASE12_EXECUTABLE || undefined;
const port = "4391";
const origin = "http://localhost:" + port;
let server;
let browser;
let ownsTestConfig = false;

function start(...args) {
  return spawn(process.execPath, ["node_modules/next/dist/bin/next", ...args], {
    env: {
      ...process.env,
      NEXT_PUBLIC_SITE_URL: origin,
      ...(args[0] === "dev"
        ? {
            ABYZZ_DRAFT_FIXTURE: "1",
            ABYZZ_DRAFT_FIXTURE_DIRECTORY: local,
          }
        : {}),
    },
    stdio: "inherit",
  });
}

async function stop() {
  if (server?.exitCode === null && !server.signalCode) {
    const closed = once(server, "exit");
    server.kill();
    await closed;
  }
  server = undefined;
}

async function ready(base = origin) {
  for (let attempt = 0; attempt < 90; attempt++) {
    const response = await fetch(base + "/experiments").catch(() => null);
    if (response?.ok) return response;
    if (server) assert.equal(server.exitCode, null);
    await delay(500);
  }
  throw new Error("The fixture server did not start.");
}

try {
  await mkdir(notes, { recursive: true });
  await mkdir(path.join(vault, ".obsidian"));
  await writeFile(path.join(vault, ".obsidian", "app.json"), "{}");
  await sharp({
    create: { width: 320, height: 120, channels: 3, background: "#aa7042" },
  })
    .png()
    .toFile(path.join(vault, "Pasted diagram.png"));
  await writeFile(
    path.join(notes, "Short catalogue.md"),
    "---\nctf: Invented event\nsummary: Reviewed DEMO_CTF{example_value} and invented-answer-726\n---\n" +
      "Flag: invented-answer-726\nA brief catalogue note with DEMO_CTF{example_value}.\n"
  );
  await writeFile(
    path.join(notes, "Long catalogue.md"),
    long +
      "\nA separate line in the same paragraph.\n\n## Inventory\n\n" +
      binary +
      "\n\n| Record | Data |\n| --- | --- |\n| A | " +
      binary +
      " |\n\n" +
      "\x60\x60\x60text\n" +
      binary +
      "\nSecond line.\n\x60\x60\x60\n"
  );
  await writeFile(
    path.join(notes, "Image catalogue.md"),
    "A catalogue of visuals.\n\n![[Pasted diagram.png|160]]\n\n" +
      "![[Pasted diagram.png|Archive shelf]]\n\n![[Pasted diagram.png]]\n"
  );
  const imported = await importObsidian({
    vault,
    notes: [notes],
    operations,
    draftAssets: assets,
    report: path.join(root, "report.md"),
  });
  assert.equal(imported.written, 3);
  fixtures.push(
    ...(await readdir(operations))
      .filter((file) => file.startsWith("vault-" + folder + "-"))
      .map((file) => file.slice(0, -3))
  );
  assert.equal(fixtures.length, 3);
  const imageSlug = fixtures.find((slug) => slug.includes("image-catalogue"));
  const filename = (await readdir(path.join(assets, imageSlug)))[0];
  const mediaURL = "/_drafts/" + imageSlug + "/" + filename;

  await writeFile(
    "tsconfig.abyzz-draft-fixture.json",
    '{ "extends": "./tsconfig.json" }\n',
    { flag: "wx" }
  );
  ownsTestConfig = true;
  server = start("dev", "--port", port);
  const dev = origin;
  const draftList = await (await ready(dev)).text();
  assert.ok(
    draftList.includes("DRAFT"),
    "Development lists the imported drafts."
  );
  assert.doesNotMatch(draftList, /DEMO_CTF|invented-answer-726/);
  const devHome = await (await fetch(dev)).text();
  assert.match(devHome, /From the experiments/);
  assert.match(devHome, /Short catalogue/);
  assert.match(devHome, /DRAFT/);
  assert.doesNotMatch(devHome, /DEMO_CTF|invented-answer-726/);
  const servedMedia = await fetch(dev + mediaURL);
  assert.equal(servedMedia.status, 200);
  assert.match(servedMedia.headers.get("x-robots-tag"), /noindex/);
  const devIndex = await (await fetch(dev + "/experiments/index.json")).json();
  assert.ok(devIndex.every(({ slug }) => !fixtures.includes(slug)));
  browser = await chromium.launch({
    executablePath,
    channel: process.env.PHASE12_BROWSER || undefined,
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(dev + "/experiments");
  assert.doesNotMatch(
    await page.locator("main").innerText(),
    /DEMO_CTF|invented-answer-726/
  );
  await page.addInitScript(() =>
    localStorage.setItem("abyzz:reading", JSON.stringify({ size: 140 }))
  );
  const clientErrors = [];
  page.on("pageerror", (error) => clientErrors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      !message.text().startsWith("Failed to load resource")
    )
      clientErrors.push(message.text());
  });
  for (const slug of fixtures) {
    for (const width of [1919, 1440, 1280, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const entry = await page.goto(dev + "/experiments/" + slug);
      assert.equal(entry.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      const prose = page.locator("[data-entry-prose]:visible");
      const expected = slug.includes("long-catalogue");
      assert.equal(
        await prose.getAttribute("data-drop-initial"),
        String(expected)
      );
      try {
        await page.getByRole("navigation", { name: "On this page" }).waitFor({
          state: expected ? "visible" : "hidden",
          timeout: 10_000,
        });
      } catch (error) {
        throw new Error(
          JSON.stringify({
            width,
            slug,
            clientErrors,
            headings: await prose.locator("h2,h3").allTextContents(),
          }),
          { cause: error }
        );
      }
      assert.deepEqual(
        await page.evaluate(() => {
          const visible = (selector) =>
            [...document.querySelectorAll(selector)].find(
              (node) => node.getClientRects().length
            );
          const title = visible("main h1").getBoundingClientRect();
          const article = visible(
            "[data-entry-column]"
          ).getBoundingClientRect();
          const items = Array.from(
            visible('[id="overview"]').lastElementChild.children
          ).map((item) => item.getBoundingClientRect());
          return {
            aligned: Math.abs(title.left - article.left) < 1,
            fits: document.documentElement.scrollWidth <= innerWidth,
            metadata: items.every((a, index) =>
              items
                .slice(index + 1)
                .every(
                  (b) =>
                    a.right <= b.left ||
                    b.right <= a.left ||
                    a.bottom <= b.top ||
                    b.bottom <= a.top
                )
            ),
          };
        }),
        { aligned: true, fits: true, metadata: true },
        slug + " at " + width
      );
      if (expected && width === 390) {
        const code = page.locator("[data-entry-prose] pre:visible");
        assert.equal(
          await code.evaluate((el) => el.scrollWidth > el.clientWidth),
          true
        );
        assert.equal(await prose.locator("br").count(), 1);
        assert.equal(
          await prose
            .locator("p")
            .first()
            .evaluate(
              (p) => getComputedStyle(p, "::first-letter").initialLetter
            ),
          "3"
        );
      }
      if (width === 1919 || width === 390)
        await page.screenshot({
          path: path.join(artifacts, slug + "-" + width + ".png"),
        });
    }
  }
  await page.goto(dev + "/experiments/" + imageSlug);
  const trigger = page.getByRole("button", { name: /Enlarge image/ }).first();
  const img = trigger.locator("img");
  assert.equal(await img.getAttribute("width"), "160");
  assert.equal(await img.getAttribute("height"), "60");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(
    await trigger.evaluate((el) => el === document.activeElement),
    true
  );
  assert.deepEqual(clientErrors, []);
  await browser.close();
  browser = undefined;
  await stop();

  assert.equal((await once(start("build"), "exit"))[0], 0);
  server = start("start", "--port", port);
  const production = await ready();
  const prodHome = await (await fetch(origin)).text();
  assert.doesNotMatch(prodHome, /Short catalogue|DEMO_CTF|invented-answer-726/);
  assert.ok(fixtures.every((slug) => !prodHome.includes(slug)));
  assert.ok(
    !(await production.text()).includes("Short catalogue"),
    "Production omits the local draft list."
  );
  assert.equal((await fetch(origin + "/experiments/" + imageSlug)).status, 404);
  assert.equal((await fetch(origin + mediaURL)).status, 404);
  assert.equal(
    (await fetch(origin + mediaURL.replace("/_drafts/", "/draft-media/")))
      .status,
    404
  );
  const sitemap = await (await fetch(origin + "/sitemap.xml")).text();
  assert.ok(fixtures.every((slug) => !sitemap.includes(slug)));
  console.log(
    "PASS three draft layouts at five widths, six temporary screenshots, overflow, lightbox, draft media and production exclusion."
  );
} finally {
  await browser?.close();
  await stop();
  if (ownsTestConfig)
    await rm("tsconfig.abyzz-draft-fixture.json", { force: true });
  for (const slug of fixtures) {
    await rm(path.join(operations, slug + ".md"), { force: true });
    await rm(path.join(assets, slug), { recursive: true, force: true });
  }
  await rm(root, { recursive: true, force: true });
}
