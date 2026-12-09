import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const primary = "rgb(255, 154, 46)";
const secondary = "rgb(243, 239, 232)";

async function check(page, target, from, to, reduced) {
  const state = () =>
    target.evaluate((item) => {
      const label = getComputedStyle(item.querySelector(".stub-label"));
      const tail = getComputedStyle(item.querySelector(".stub-tail"));
      const offset =
        tail.transform === "none" ? 0 : new DOMMatrix(tail.transform).m41;
      return [
        label.backgroundColor,
        tail.backgroundColor,
        offset,
        item.getBoundingClientRect().height,
      ];
    });
  await page.mouse.move(0, 0);
  const start = await state();
  assert.deepEqual(start.slice(0, 3), [from, from, 0]);
  assert.ok(start[3] >= 44);
  const offset = reduced ? 0 : 6;
  await target.hover();
  await target.evaluate((item) =>
    Promise.all(
      item
        .querySelector(".stub-tail")
        .getAnimations()
        .map((animation) => animation.finished)
    )
  );
  assert.deepEqual((await state()).slice(0, 3), [to, to, offset]);
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  await target.focus();
  await target.evaluate((item) =>
    Promise.all(
      item
        .querySelector(".stub-tail")
        .getAnimations()
        .map((animation) => animation.finished)
    )
  );
  assert.equal(
    await target.evaluate((item) => item.matches(":focus-visible")),
    true
  );
  assert.deepEqual((await state()).slice(0, 3), [to, to, offset]);
}

try {
  for (const reduced of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 960 },
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    for (const [path, name, from, to] of [
      ["/", "Read Lab Notes", primary, secondary],
      ["/about", "View profile", primary, secondary],
      ["/about#d-mail", "Send D-Mail", primary, secondary],
      ["/profile", /GitHub xoabi/, secondary, primary],
      ["/profile", /LinkedIn abijith-anna/, secondary, primary],
      ["/projects/hybridscope", /View on GitHub/, secondary, primary],
    ]) {
      await page.goto(new URL(path, origin).href);
      await page.evaluate(() => document.fonts.ready);
      await check(
        page,
        page.getByRole("link", { name, exact: true }),
        from,
        to,
        reduced
      );
    }
    await page.close();
  }
  console.log(
    "Ticket hover and focus colors, 6px tear, reduced motion and target size passed"
  );
} finally {
  await browser.close();
}
