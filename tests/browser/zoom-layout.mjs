import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

export const zoomSizes = [
  [50, 3838, 1900],
  [67, 2864, 1418],
  [80, 2399, 1188],
  [90, 2132, 1056],
  [100, 1919, 950],
  [110, 1745, 864],
  [125, 1535, 760],
  [150, 1279, 633],
  [200, 960, 475],
  [300, 640, 317],
  [400, 480, 238],
];

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const output = resolve("docs/reference/diffs/zoom-layout");
const routes = [
  "/",
  "/archive",
  "/archive/example-note",
  "/operations",
  "/operations/example-operation",
  "/projects",
  "/about",
  "/about#d-mail",
  "/license",
  ...["windows", "dfir", "artifacts", "forensics", "testing"].map(
    (tag) => "/tags/" + tag
  ),
  "/missing-zoom-check",
];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  for (const [percent, width, height] of zoomSizes) {
    await page.setViewportSize({ width, height });
    for (const route of routes) {
      await page.goto(new URL(route, origin).href);
      const heading = route.includes("#") ? "#d-mail h2" : "main h1";
      await page.locator(heading + ":visible").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(
        () => document.documentElement.dataset.field === "Alpha"
      );
      const failures = await page.evaluate(
        ({ heading, width, height }) => {
          const errors = [];
          const root = document.documentElement;
          const box = (selector) => {
            const el = document.querySelector(selector);
            return el && getComputedStyle(el).visibility !== "hidden"
              ? el.getBoundingClientRect()
              : null;
          };
          const overlap = (a, b) =>
            a &&
            b &&
            a.left < b.right &&
            b.left < a.right &&
            a.top < b.bottom &&
            b.top < a.bottom;
          const wallpaper = box(".folio-wallpaper");
          const footer = box(".folio-footer");
          const head = box(".folio-head");
          if (root.scrollWidth > width) errors.push("horizontal overflow");
          if (wallpaper.height !== height || wallpaper.top !== 0)
            errors.push("wallpaper coverage");
          if (
            root.scrollHeight <= height + 1 &&
            Math.abs(footer.bottom - height) > 1
          )
            errors.push("short footer not at viewport bottom");
          if (
            root.scrollHeight > height + 1 &&
            Math.abs(footer.bottom + scrollY - root.scrollHeight) > 1
          )
            errors.push("long footer not at document end");
          if (box(heading).top < head.bottom - 1)
            errors.push("heading behind masthead");
          if (overlap(box(".lab-badge"), box("#scroll-ruler")))
            errors.push("badge under ruler");
          if (overlap(box(".lab-player-toggle"), box("#scroll-ruler")))
            errors.push("key under ruler");
          return errors;
        },
        { heading, width, height }
      );
      assert.deepEqual(failures, [], percent + "% " + route);
      if ([50, 100, 200].includes(percent)) {
        const name =
          route === "/" ? "home" : route.slice(1).replaceAll(/[/#]/g, "-");
        await page.screenshot({
          path: resolve(output, percent + "-" + name + ".png"),
        });
      }
    }
    console.log(
      percent +
        "%, " +
        width +
        "×" +
        height +
        ": " +
        routes.length +
        " route checks passed"
    );
  }
} finally {
  await browser.close();
}
