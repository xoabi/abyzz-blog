import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const text = "gjpqyQ Distant Strangers";
const targets = [
  ".lab-player-field-caption",
  ".lab-player-credit strong",
  ".lab-player-credit > span",
  ".lab-player-queue button span:last-child",
];

try {
  for (const width of [3838, 1919, 960]) {
    for (const size of [85, 100, 140]) {
      const page = await browser.newPage({
        viewport: { width, height: Math.round((950 * width) / 1919) },
        reducedMotion: "reduce",
      });
      await page.addInitScript((size) => {
        localStorage.setItem("abyzz:reading", JSON.stringify({ size }));
      }, size);
      await page.goto(origin);
      await page.getByRole("button", { name: "Open music player" }).click();
      await page.getByRole("button", { name: /^Tracks/ }).click();
      await page.evaluate(() => document.fonts.ready);
      const issues = await page.evaluate(
        ({ targets, text }) => {
          const found = targets.map((selector) =>
            document.querySelector(selector)
          );
          if (found.some((item) => !item)) return ["Missing text target"];
          return found.flatMap((item) => {
            item.textContent = text;
            const style = getComputedStyle(item);
            const fontSize = parseFloat(style.fontSize);
            const lineHeight = parseFloat(style.lineHeight);
            return lineHeight / fontSize >= 1.25 &&
              parseFloat(style.paddingBlockEnd) / fontSize >= 0.11 &&
              item.scrollHeight <= item.clientHeight + 1
              ? []
              : [
                  item.className +
                    ": " +
                    [lineHeight, item.scrollHeight, item.clientHeight],
                ];
          });
        },
        { targets, text }
      );
      assert.deepEqual(issues, [], width + "px / " + size + "% text");
      await page.close();
    }
    console.log(
      width + "px: all four clamped text targets passed at 85%, 100%, and 140%"
    );
  }
} finally {
  await browser.close();
}
