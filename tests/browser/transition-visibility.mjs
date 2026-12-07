import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});

try {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addInitScript(() => {
    const start = document.startViewTransition;
    window.hiddenTabAborts = 0;
    document.startViewTransition = (options) => {
      const transition = start.call(document, options);
      if (!window.simulateHiddenTab) return transition;
      // Preserve the native update and completion promises while reproducing
      // Chromium's hidden-document rejection of the animation.
      transition.skipTransition();
      const ready = transition.ready.catch(() => {
        window.hiddenTabAborts++;
        throw new DOMException(
          "Transition was aborted because of invalid state. Document hidden",
          "InvalidStateError"
        );
      });
      return Object.defineProperty(transition, "ready", {
        configurable: true,
        value: ready,
      });
    };
  });

  await page.goto(new URL("/operations", origin).href);
  const link = page.getByRole("link", { name: /Example Operation/ });
  await link.waitFor();
  await page.evaluate(() => {
    window.simulateHiddenTab = true;
  });
  await link.click();
  await page
    .getByRole("heading", { name: "Example Operation", exact: true })
    .waitFor();
  await page.waitForFunction(
    () => window.hiddenTabAborts > 0 && !document.__reactViewTransition
  );
  assert.deepEqual(errors, []);
  console.log(
    "Hidden-tab animation abort leaves navigation and the browser console clean"
  );
} finally {
  await browser.close();
}
