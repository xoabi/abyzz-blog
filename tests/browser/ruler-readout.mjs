import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL ?? "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.PHASE12_EXECUTABLE || undefined,
});
const route = new URL("/notes/example-note", origin).href;

try {
  for (const width of [1919, 1536, 1280, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    try {
      await page.goto(route);
      const rail = page.getByRole("scrollbar", {
        name: "Page scroll position",
      });
      await rail.waitFor();
      const readout = rail.locator(".scroll-ruler-readout");
      for (const fraction of [0, 0.5, 1]) {
        await page.evaluate((fraction) => {
          scrollTo(
            0,
            fraction * (document.documentElement.scrollHeight - innerHeight)
          );
        }, fraction);
        await page.waitForFunction(
          (value) =>
            document
              .querySelector("#scroll-ruler")
              .getAttribute("aria-valuenow") === value,
          String(fraction * 100)
        );
        await rail.locator(".scroll-ruler-marker").hover();
        const metrics = await readout.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const marker = document
            .querySelector(".scroll-ruler-marker")
            .getBoundingClientRect();
          const dots = document
            .querySelector(".scroll-ruler-dots")
            .getBoundingClientRect();
          const masthead = document
            .querySelector(".folio-head")
            .getBoundingClientRect();
          const footer = document
            .querySelector(".folio-footer")
            .getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            visible: style.opacity === "1",
            rectangle:
              style.borderRadius === "0px" &&
              style.boxShadow === "none" &&
              style.borderWidth === "0px",
            gap: dots.left - box.right,
            safe:
              box.left >= 0 &&
              box.right <= innerWidth &&
              box.top >= Math.max(0, masthead.bottom) &&
              box.bottom <= Math.min(innerHeight, footer.top),
            offset: Math.abs(
              (box.top + box.bottom - marker.top - marker.bottom) / 2
            ),
          };
        });
        assert.equal(metrics.visible, true, `${width} / ${fraction}`);
        assert.equal(metrics.rectangle, true);
        assert.equal(metrics.gap, 12);
        assert.equal(metrics.safe, true, `${width} / ${fraction}`);
        if (fraction === 0.5)
          assert.ok(metrics.offset <= 1, `${width}: ${metrics.offset}px`);
      }
    } finally {
      await page.close();
    }
  }
  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await touch.goto(route);
  const indicator = touch.locator('#scroll-ruler[data-scrollable="true"]');
  await indicator.waitFor();
  assert.equal((await indicator.boundingBox()).width, 4);
  assert.equal(
    await indicator.locator(".scroll-ruler-readout").isVisible(),
    false
  );
  console.log(
    "Readout passed top, middle, and bottom at four widths; touch indicator remains 4px."
  );
} finally {
  await browser.close();
}
