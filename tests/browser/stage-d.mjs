import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { browserArtifacts } from "./artifacts.mjs";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const entry = "/experiments/example-operation";

const output = browserArtifacts("stage-d");

const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const pending = (page, pixels = 0) =>
  page.waitForFunction((minimum) => scrollY > minimum, pixels);
const dormant = (page) =>
  page.waitForFunction(() => !document.querySelector(".click-marker").getAnimations().length);

async function spinMouse(page) {
  for (let n = 0; n < 17; n++) {
    await page.mouse.move(75 + n * 20, 235 + Math.sin(n / 5) * 70);
  }
}

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 640 },
  });
  await page.goto(new URL(entry, origin).href);
  const ruler = page.getByRole("scrollbar", { name: "Page scroll position" });
  await ruler.waitFor();
  const thumb = ruler.locator(".scroll-ruler-thumb");
  const track = await ruler.boundingBox();
  const handle = await thumb.boundingBox();
  assert.equal(track.width, 28);
  assert.ok(handle.height >= 40);
  assert.equal(await ruler.getAttribute("aria-valuenow"), "0");
  assert.equal(await ruler.getAttribute("aria-orientation"), "vertical");
  assert.equal(await ruler.getAttribute("aria-valuemin"), "0");
  assert.equal(await ruler.getAttribute("aria-valuemax"), "100");
  assert.equal(await page.locator("#folio-scroll-content").count(), 1);

  const x = track.x + track.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Leave the narrow track during drag to verify pointer capture.
  await page.mouse.move(x - 120, y + (track.height - handle.height) * 0.55, {
    steps: 10,
  });
  await page.waitForFunction(
    () =>
      +document.querySelector("#scroll-ruler").getAttribute("aria-valuenow") >=
      53
  );
  const percent = Number(await ruler.getAttribute("aria-valuenow"));
  assert.ok(percent >= 53 && percent <= 57, "drag near 55 percent");
  assert.match(await ruler.getAttribute("aria-valuetext"), /^5\d%, \S/);
  assert.ok(
    (await ruler.locator(".scroll-ruler-readout").innerText()).includes(
      percent + "%"
    )
  );
  await page.mouse.up();
  assert.equal(await ruler.getAttribute("data-dragging"), "false");

  await ruler.press("Home");
  await page.waitForFunction(() => scrollY === 0);
  await page.mouse.click(x, track.y + track.height - 4);
  await pending(page);
  const pageJump = await page.evaluate(() =>
    Math.min(innerHeight, document.documentElement.scrollHeight - innerHeight)
  );
  assert.equal(await page.evaluate(() => scrollY), pageJump);
  await ruler.press("End");
  await page.waitForFunction(
    () =>
      document.querySelector("#scroll-ruler").getAttribute("aria-valuenow") ===
      "100"
  );
  await ruler.press("Home");
  await page.waitForFunction(() => scrollY === 0);
  await page.locator(".folio-brand").focus();
  await page.mouse.move(100, 180);
  await page.keyboard.press("PageDown");
  await pending(page);
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("#scroll-ruler")).opacity === "0"
  );
  await page.mouse.move(x, track.y + 8);
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("#scroll-ruler")).opacity === "1"
  );
  console.log(
    "Ruler drag, capture, track click, heading, ARIA, keyboard, and idle fade passed"
  );

  for (const width of [1919, 1280]) {
    await page.setViewportSize({ width, height: 640 });
    for (const [path, label] of [
      ["/", "home"],
      [entry, "entry"],
    ]) {
      await page.goto(new URL(path, origin).href);
      await page.evaluate(() => document.fonts.ready);
      await ruler.waitFor();
      await page.evaluate(() =>
        scrollTo(
          0,
          Math.min(
            270,
            (document.documentElement.scrollHeight - innerHeight) / 3
          )
        )
      );
      await pending(page);
      await ruler.hover({ position: { x: 14, y: 80 } });
      await page.waitForFunction(
        () =>
          getComputedStyle(document.querySelector(".scroll-ruler-readout"))
            .opacity === "1"
      );
      await page.screenshot({
        path: resolve(output, `ruler-${label}-${width}.png`),
      });
    }
  }

  await page.goto(new URL(entry, origin).href);
  await page.locator('html[data-click-marker="off"]').waitFor({ state: "attached" });
  await spinMouse(page);
  await dormant(page);
  await page.getByRole("button", { name: "Reading settings", exact: true }).click();
  await page.getByRole("switch", { name: "Click marker" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Reading settings" }).waitFor({ state: "hidden" });
  await spinMouse(page);
  const marker = page.locator(".click-marker");
  assert.equal(await marker.evaluate(el => el.getAnimations().length), 0);
  await page.mouse.click(10, 240);
  await page.waitForFunction(() => document.querySelector(".click-marker").getAnimations().length === 1);
  assert.equal(await marker.evaluate(el => getComputedStyle(el).pointerEvents), "none");
  await dormant(page);
  await page.mouse.wheel(0, 340);
  await pending(page);
  await page
    .getByRole("button", { name: "Reading settings", exact: true })
    .click();
  await page.getByRole("dialog", { name: "Reading settings" }).waitFor();
  await page.keyboard.press("Escape");
  await dormant(page);
  const code = page.getByRole("region", { name: "Code block" });
  const pre = (await code.count()) ? code.first() : page.locator("pre").first();
  await pre.hover();
  await dormant(page);
  await page.goto(new URL("/about#d-mail", origin).href);
  await page.locator("#d-mail").hover();
  await dormant(page);
  await page.setViewportSize({ width: 1280, height: 1400 });
  await page.goto(origin);
  await page
    .locator("#scroll-ruler[data-scrollable='false']")
    .waitFor({ state: "attached" });
  assert.equal(await ruler.count(), 0);
  console.log(
    "Click marker renders and settles, passes clicks and wheel events, and skips code and D-Mail"
  );
  await page.close();

  for (const [name, options] of [
    ["touch", { isMobile: true, hasTouch: true }],
    ["reduced motion", { reducedMotion: "reduce" }],
    ["Save-Data", {}],
    ["reading preference", {}],
  ]) {
    const restricted = await browser.newPage({
      viewport: { width: 390, height: 640 },
      ...options,
    });
    if (name === "Save-Data") {
      await restricted.addInitScript(() => {
        Object.defineProperty(navigator, "connection", {
          value: Object.assign(new EventTarget(), { saveData: true }),
        });
      });
    }
    await restricted.addInitScript((cursor) => {
      localStorage.setItem("abyzz:reading", JSON.stringify({ cursor }));
    }, name !== "reading preference");
    await restricted.goto(new URL(entry, origin).href);
    await restricted.waitForFunction(
      () =>
        document.querySelector("#scroll-ruler").dataset.scrollable === "true"
    );
    await restricted.mouse.click(10, 240);
    assert.equal(await restricted.locator(".click-marker").evaluate(el => el.getAnimations().length), 0);
    await dormant(restricted);
    if (name === "touch") {
      assert.equal(await restricted.getByRole("scrollbar").count(), 0);
      assert.deepEqual(
        await restricted
          .locator("#scroll-ruler")
          .evaluate((el) => [
            getComputedStyle(el).width,
            getComputedStyle(el).pointerEvents,
          ]),
        ["4px", "none"]
      );
    }
    console.log("Click marker disabled:", name);
    await restricted.close();
  }
} finally {
  await browser.close();
}
