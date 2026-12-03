import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { worldlineFromHash } from "../../lib/meter.ts";

const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const origin = process.env.PHASE12_URL || "http://localhost:3000";
const page = await browser.newPage({ reducedMotion: "no-preference" });
page.setDefaultTimeout(7000);
await page.addInitScript(() => {
  // Use the saved opt-in path. The UI toggle arrives with Reading Settings.
  localStorage.setItem("abyzz:sound", "on");
  window.audioStarts = [];
  window.scrambles = 0;
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.oldValue === "true") window.scrambles++;
    }
  }).observe(document, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-scrambling"],
    attributeOldValue: true,
  });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.audioStarts.push(this.buffer.duration);
    return start.apply(this, args);
  };
});
const selector = ".divergence-meter";
const meter = page.locator(selector);
const cycle = page.locator(".meter-cycle");
const settled = () =>
  page.waitForFunction((sel) => {
    const meter = document.querySelector(sel);
    return meter && meter.dataset.target === meter.dataset.reading;
  }, selector);
const assertMode = async (prefix) =>
  assert.ok((await meter.getAttribute("aria-label")).startsWith(prefix));

try {
  await page.goto(origin);
  await assertMode("Log ");
  assert.match(await meter.getAttribute("data-target"), /^\d+\.\d{6}$/);
  assert.equal(await page.evaluate(() => window.audioStarts.length), 0);
  if (process.env.PHASE12_PUBLISHED_FIXTURE) {
    assert.match(await meter.getAttribute("data-target"), /^2\./);
  }

  await cycle.focus();
  await page.keyboard.press("Enter");
  await assertMode("Worldline ");
  await page.waitForFunction(() => window.scrambles === 1);
  await settled();
  await page.waitForFunction(() => window.audioStarts.length === 7);
  const nixieDuration = await page.evaluate(() => window.audioStarts[0]);

  await cycle.click();
  await assertMode("Lab time ");
  await page.waitForFunction(() => window.scrambles === 2);
  await page.waitForSelector(`${selector}[data-live="true"]`);
  await page.waitForFunction(() => window.audioStarts.length === 13);
  const time = await meter.getAttribute("data-target");
  assert.match(time, /^\d{2}\.\d{4}$/);
  await page.waitForFunction(
    ([sel, time]) => document.querySelector(sel).dataset.target !== time,
    [selector, time]
  );
  assert.equal(await meter.getAttribute("data-scrambling"), "false");
  assert.equal(await page.evaluate(() => window.audioStarts.length), 13);
  await page.setViewportSize({ width: 390, height: 980 });
  assert.ok(
    await meter.evaluate((rack) => {
      const last = rack.lastElementChild.getBoundingClientRect();
      return last.right <= rack.getBoundingClientRect().right;
    }),
    "the entire clock fits inside the mobile rack"
  );

  await cycle.click();
  await assertMode("Log ");
  await page.waitForFunction(() => window.scrambles === 3);
  await settled();
  await page.waitForFunction(() => window.audioStarts.length === 20);

  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: /Lab Notes/ })
    .click();
  await page.waitForURL("**/archive");
  await page.waitForFunction(() => window.scrambles === 4);
  await settled();
  await page.waitForFunction(
    (duration) =>
      window.audioStarts.filter((value) => value === duration).length >= 27,
    nixieDuration
  );
  await assertMode("Worldline ");

  const reduced = await browser.newPage({ reducedMotion: "reduce" });
  await reduced.goto(origin);
  await reduced.locator(".meter-cycle").click();
  assert.equal(
    await reduced.locator(selector).getAttribute("data-scrambling"),
    "false"
  );
  await reduced.goto(new URL("/missing-stage-b", origin).href);
  assert.equal(
    await reduced.locator(selector).getAttribute("data-reading"),
    "0.000000"
  );
  if (process.env.PHASE12_PUBLISHED_FIXTURE) {
    for (const [folder, slug] of [
      ["archive", "example-note"],
      ["operations", "example-operation"],
    ]) {
      // The temporary build publishes both sample drafts. Hash those same bytes.
      const source = await readFile(`content/${folder}/${slug}.mdx`, "utf8");
      const hash = createHash("sha256")
        .update(source.replace("draft: true", "draft: false"))
        .digest("hex");
      await reduced.goto(new URL(`/${folder}/${slug}`, origin).href);
      assert.equal(
        await reduced.locator(selector).getAttribute("aria-label"),
        "Worldline " + worldlineFromHash(hash)
      );
    }
    await reduced.goto(new URL("/tags/windows", origin).href);
    assert.match(
      await reduced.locator(selector).getAttribute("aria-label"),
      /^Worldline [01]\.\d{6}$/
    );
    console.log(
      "PASS published record count, both source-derived detail meters, and tag Worldline"
    );
  }
  console.log(
    "PASS Log default, keyboard cycling, clock tick, route scramble, one sound per locking digit, reduced motion and fixed 404"
  );
} finally {
  await browser.close();
}
