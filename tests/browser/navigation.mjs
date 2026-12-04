import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const output = resolve(
  "docs/reference/diffs",
  process.env.PHASE12_STAGE || "stage-ab-fixes"
);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  reducedMotion: "no-preference",
});

await page.addInitScript(() => {
  const rects = () =>
    [
      ".folio-brand",
      ".folio-nav",
      ".folio-wallpaper",
      ".wallpaper-center",
      ".wallpaper-edge",
    ].map((selector) => {
      const { x, y, width, height } = document
        .querySelector(selector)
        .getBoundingClientRect();
      return [x, y, width, height];
    });
  window.readRects = rects;
  window.routeFrames = [];
  const start = document.startViewTransition?.bind(document);
  if (!start) return;
  document.startViewTransition = (...args) => {
    const transition = start(...args);
    const frames = [];
    window.routeFrames.push(frames);
    let finished = false;
    function sample() {
      frames.push({ rects: rects(), scroll: scrollY });
      if (!finished) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    transition.finished
      .finally(() => {
        finished = true;
      })
      .catch(() => {});
    return transition;
  };
});

try {
  await page.goto(origin);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(output, "stationary-wallpaper.png") });
  const nav = page.getByRole("navigation", { name: "Primary" });
  assert.equal(await nav.locator("[aria-current]").count(), 0);
  const sequence = [
    ["/archive", /Lab Notes/],
    ["/operations", /Experiments/],
    ["/projects", /Gadgets/],
    ["/about", /About/],
    ["/", null],
  ];
  for (const [path, label] of sequence) {
    const expanded = await page.evaluate(() => window.readRects());
    await page.evaluate(() => window.scrollTo(0, 9999));
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(resolve))
    );
    const previous = await page.evaluate(() => ({
      rects: window.readRects(),
      count: window.routeFrames.length,
    }));
    const target = label
      ? nav.getByRole("link", { name: label })
      : page.locator(".folio-brand");
    await target.click();
    await page.waitForURL((url) => url.pathname === path);
    await page.waitForFunction(
      (previous) =>
        window.routeFrames.length > previous.count &&
        window.routeFrames.at(-1).length >= 2,
      previous
    );
    await page.screenshot({
      path: resolve(output, "transition-" + (path.slice(1) || "home") + ".png"),
    });
    await page.waitForFunction(() => scrollY === 0);
    await page.waitForTimeout(340);
    const actual = await page.evaluate(() => ({
      rects: window.readRects(),
      frames: window.routeFrames.at(-1),
      scroll: scrollY,
    }));
    assert.deepEqual(
      actual.rects,
      expanded,
      path + " moved the expanded shell"
    );
    assert.equal(actual.scroll, 0);
    for (const frame of actual.frames)
      assert.deepEqual(
        frame.rects.slice(2),
        previous.rects.slice(2),
        path + " moved the wallpaper during the transition"
      );
    assert.equal(await nav.locator("[aria-current]").count(), label ? 1 : 0);
    if (label) assert.equal(await target.getAttribute("aria-current"), "page");
    console.log(
      path,
      "0 px shell delta and",
      actual.frames.length,
      "stationary wallpaper frames"
    );
  }
  if (process.env.PHASE12_PUBLISHED_FIXTURE) {
    for (const [path, label] of [
      ["/archive/example-note", /Lab Notes/],
      ["/operations/example-operation", /Experiments/],
    ]) {
      await page.goto(new URL(path, origin).href);
      const link = nav.getByRole("link", { name: label });
      await page.waitForFunction(() =>
        document.querySelector(".folio-nav [aria-current='page']")
      );
      assert.equal(await link.getAttribute("aria-current"), "page");
    }
  }
  await page.goto(new URL("/about", origin).href);
  for (const [label, hash] of [
    ["D-Mail", "#d-mail"],
    ["About", ""],
  ]) {
    const link = nav.getByRole("link", { name: new RegExp(label) });
    await link.click();
    await page.waitForURL(
      (url) => url.pathname === "/about" && url.hash === hash
    );
    await page.waitForFunction(
      (label) =>
        document
          .querySelector(".folio-nav [aria-current='page']")
          ?.textContent.includes(label),
      label
    );
    assert.equal(await link.getAttribute("aria-current"), "page");
  }
  await page.goto(new URL("/archive/unknown-record", origin).href);
  await page.waitForSelector("[data-not-found]");
  await page.waitForFunction(
    () => !document.querySelector(".folio-nav [aria-current]")
  );
} finally {
  await browser.close();
}
