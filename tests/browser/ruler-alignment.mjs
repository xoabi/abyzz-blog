import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL ?? "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.PHASE12_EXECUTABLE || undefined,
});
const centre = (box) => box.x + box.width / 2;
let cases = 0;
let maximumOffset = 0;

try {
  for (const density of [1, 1.25, 1.5, 2]) {
    for (const zoom of [0.5, 0.8, 1, 1.25, 2]) {
      // Desktop page zoom changes the CSS viewport and effective device ratio.
      const page = await browser.newPage({
        deviceScaleFactor: density * zoom,
        reducedMotion: "reduce",
      });
      try {
        for (const width of [1919, 1536, 1280]) {
          const label = `${width}px at ${zoom * 100}% and ${density}×`;
          await page.setViewportSize({
            width: Math.round(width / zoom),
            height: Math.round(900 / zoom),
          });
          await page.goto(new URL("/notes/example-note", origin).href);
          const rail = page.locator('#scroll-ruler[role="scrollbar"]');
          await rail.waitFor();
          const marker = rail.locator(".scroll-ruler-marker");
          const dots = rail.locator(".scroll-ruler-dots");
          const tick = rail.locator(".scroll-ruler-ticks i").first();
          const assertAligned = async (state, expectedWidth) => {
            const [markerBox, dotsBox, tickBox] = await Promise.all([
              marker.boundingBox(),
              dots.boundingBox(),
              tick.boundingBox(),
            ]);
            for (const box of [markerBox, tickBox]) {
              const offset = Math.abs(centre(box) - centre(dotsBox));
              maximumOffset = Math.max(maximumOffset, offset);
              assert.ok(offset <= 0.5, `${label} ${state}: ${offset}px`);
            }
            assert.equal(markerBox.width, expectedWidth, `${label} ${state}`);
            assert.equal(dotsBox.width, 4, label);
            assert.equal(tickBox.width, 8, label);
            assert.ok(markerBox.height >= 40, label);
          };
          assert.ok((await rail.boundingBox()).width >= 28, label);
          await assertAligned("at rest", 8);
          await marker.hover();
          await page.waitForFunction(
            (element) => element.getBoundingClientRect().width === 12,
            await marker.elementHandle(),
          );
          await assertAligned("hovered", 12);
          await page.mouse.move(0, 0);
          await page
            .getByRole("button", { name: "Reading settings", exact: true })
            .click();
          await page.locator(".settings-panel[open]").waitFor();
          await assertAligned("with reading panel open", 8);
          assert.equal(
            await rail.evaluate(
              (element) => getComputedStyle(element).visibility
            ),
            "hidden",
            label
          );
          cases += 2;
        }
      } finally {
        await page.close();
      }
    }
  }
  console.log(
    `${cases} panel/viewport/density/zoom cases passed, maximum centre offset ${maximumOffset}px.`
  );
} finally {
  await browser.close();
}
