import assert from "node:assert/strict";
import { chromium } from "playwright";
import { underlineFits } from "./nav-underline.mjs";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const profile = new URL("/profile", origin).href;
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
  executablePath: process.env.PHASE12_EXECUTABLE || undefined,
});

try {
  for (const [width, height, size] of [
    [393, 852, 100],
    [320, 568, 140],
    [852, 393, 140],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    if (size !== 100) {
      await page.addInitScript((size) => {
        localStorage.setItem("abyzz:reading", JSON.stringify({ size }));
      }, size);
    }
    await page.goto(profile);
    await page.evaluate(() => document.fonts.ready);
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    const nav = page.getByRole("navigation", { name: "Primary" });
    const masthead = page.locator(".folio-head");
    const main = page.locator("#main-content");
    const closed = await masthead.boundingBox();
    const content = await main.boundingBox();
    assert.ok(closed.height <= 68, "the masthead should fit on one row");
    assert.ok((await menu.boundingBox()).height >= 44);
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    assert.equal(await nav.count(), 0);

    await menu.press("Enter");
    await nav.getByRole("link", { name: /Lab Notes/ }).waitFor();
    assert.equal(await menu.getAttribute("aria-expanded"), "true");
    assert.deepEqual(await masthead.boundingBox(), closed);
    assert.deepEqual(await main.boundingBox(), content);
    assert.equal(await nav.getByRole("link").count(), 6);
    assert.equal(
      await nav.getByRole("link", { name: /About/ }).getAttribute("aria-current"),
      "page"
    );
    assert.ok(
      await nav.evaluate((panel) => {
        const bounds = panel.getBoundingClientRect();
        return (
          bounds.left >= 0 &&
          bounds.right <= innerWidth &&
          bounds.bottom <= innerHeight &&
          panel.scrollWidth <= panel.clientWidth &&
          [...panel.querySelectorAll("a")].every((link) => {
            const box = link.getBoundingClientRect();
            return (
              box.height >= 44 &&
              box.width >= 44 &&
              box.left >= bounds.left &&
              box.right <= bounds.right &&
              link.scrollWidth <= link.clientWidth
            );
          })
        );
      })
    );
    await page.keyboard.press("Tab");
    assert.match(await page.locator(":focus").textContent(), /Lab Notes/);
    await page.keyboard.press("Escape");
    assert.equal(await menu.evaluate((button) => button === document.activeElement), true);
    await nav.waitFor({ state: "hidden" });

    await menu.tap();
    await nav.getByRole("link", { name: /Lab Members/ }).tap();
    await page.waitForURL("**/members");
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    await page.close();
    console.log(`${width} × ${height}, ${size}% text: ${closed.height}px masthead`);
  }

  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  await desktop.goto(profile);
  await desktop.evaluate(() => document.fonts.ready);
  const nav = desktop.getByRole("navigation", { name: "Primary" });
  assert.equal(await nav.getByRole("link").count(), 6);
  assert.equal(await desktop.getByRole("button", { name: "Menu", exact: true }).count(), 0);
  const about = nav.getByRole("link", { name: /About/ });
  await desktop.waitForFunction(underlineFits, await about.elementHandle());

  await desktop.locator('html[data-custom-cursor="off"]').waitFor({ state: "attached" });
  await desktop.mouse.move(320, 270, { steps: 12 });
  const cursorStyle = element => getComputedStyle(element).cursor;
  assert.doesNotMatch(await desktop.locator("body").evaluate(cursorStyle), /nib\.svg/);
  await desktop.getByRole("button", { name: "Reading settings" }).click();
  const cursor = desktop.getByRole("switch", { name: "Custom cursor" });
  await cursor.waitFor();
  assert.equal(await cursor.getAttribute("aria-checked"), "false");
  await cursor.click();
  await desktop.locator('html[data-custom-cursor="on"]').waitFor({ state: "attached" });
  await desktop.reload();
  await desktop.locator('html[data-custom-cursor="on"]').waitFor({ state: "attached" });
  assert.match(await desktop.locator("body").evaluate(cursorStyle), /nib\.svg/);
  assert.match(await about.evaluate(cursorStyle), /alpha\.svg/);
  assert.equal(await desktop.locator(".profile-bio code").first().evaluate(cursorStyle), "text");
  await desktop.close();
  console.log("Desktop navigation, active underline, and cursor opt-in passed.");
} finally {
  await browser.close();
}
