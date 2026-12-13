import assert from "node:assert/strict";
import { chromium } from "playwright";
import sharp from "sharp";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const articleSelector = "#folio-scroll-content .prose-content";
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
    await page.addInitScript((size) => {
      localStorage.setItem("abyzz:reading", JSON.stringify({ size }));
    }, size);
    await page.goto(new URL("/experiments/reading-sheet-fixture", origin).href);
    const prose = page.locator(articleSelector);
    assert.match(await prose.textContent(), /Synthetic museum catalogue/);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(
      (size) =>
        document.documentElement.style.getPropertyValue("--text-scale") ===
        String(size / 100),
      size
    );
    await prose.evaluate((el) =>
      window.scrollTo(0, scrollY + el.getBoundingClientRect().top - 110)
    );
    await page.waitForFunction(
      (selector) =>
        Math.abs(
          document.querySelector(selector).getBoundingClientRect().top - 110
        ) < 2,
      articleSelector
    );
    const badge = page.getByRole("button", {
      name: "Reading settings",
      exact: true,
    });
    const tap = async (control) => {
      const bounds = await control.boundingBox();
      await page.touchscreen.tap(
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height / 2
      );
    };
    const start = await page.evaluate(() => scrollY);
    await tap(badge);
    const panel = page.getByRole("dialog", { name: "Reading settings" });
    const textSize = panel.getByRole("button", {
      name: size === 140 ? /Decrease text size/ : /Increase text size/,
    });
    await textSize.waitFor();
    assert.equal(
      await page.evaluate(() => scrollY),
      start,
      "opening settings keeps the current reading position"
    );
    const before = await prose.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    const box = await panel.boundingBox();
    const viewport = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight,
      innerHeight,
    }));
    assert.ok(
      box.height <=
        viewport.height * (viewport.height <= 540 ? 0.48 : 0.38) + 1,
      JSON.stringify({ width, height, viewport, box })
    );
    assert.ok(box.y + box.height >= viewport.height - 9);
    assert.ok((await textSize.boundingBox()).height >= 44);
    await tap(textSize);
    await page.waitForFunction(
      ({ before, size, selector }) => {
        const article = document.querySelector(selector);
        const after = parseFloat(getComputedStyle(article).fontSize);
        return size === 140 ? after < before : after > before;
      },
      { before, size, selector: articleSelector }
    );
    const preview = await prose.evaluate((el) => {
      const article = el.getBoundingClientRect();
      const sheet = document
        .querySelector("#reading-settings")
        .getBoundingClientRect();
      const head = document
        .querySelector(".folio-head")
        .getBoundingClientRect();
      return {
        scrollY,
        articleTop: article.top,
        sheetTop: sheet.top,
        visible:
          Math.min(article.bottom, sheet.top) -
          Math.max(article.top, head.bottom),
      };
    });
    assert.ok(preview.visible > 72, JSON.stringify(preview));

    await panel.getByRole("button", { name: "Spacing", exact: true }).tap();
    const leading = panel.getByRole("slider", { name: "Line spacing" });
    const lineHeight = await prose.evaluate(
      (el) => getComputedStyle(el).lineHeight
    );
    await leading.press("ArrowRight");
    await page.waitForFunction(
      ({ old, selector }) =>
        getComputedStyle(document.querySelector(selector)).lineHeight !== old,
      { old: lineHeight, selector: articleSelector }
    );
    await panel.getByRole("slider", { name: "Paragraph spacing" }).focus();
    assert.equal(await panel.getByRole("slider").count(), 3);
    await panel.getByRole("button", { name: "Display", exact: true }).tap();
    const cursor = panel.getByRole("switch", { name: "Custom cursor" });
    assert.equal(await cursor.getAttribute("aria-checked"), "false");
    await cursor.tap();
    assert.equal(await cursor.getAttribute("aria-checked"), "true");
    assert.ok(
      await panel
        .locator(".settings-content")
        .evaluate((el) => el.scrollWidth <= el.clientWidth)
    );
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
    assert.equal(
      await badge.evaluate((el) => el === document.activeElement),
      true
    );
    await page.close();
    console.log(
      `${width} × ${height}, ${size}% text: sheet ${Math.round(box.height)}px, live text preview passed`
    );
  }

  for (const width of [393, 768, 1280, 1919]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    await page.goto(origin);
    const head = await page.locator(".folio-head").boundingBox();
    const tag = await page.locator(".tag-hanger").boundingBox();
    const hero = await page.locator(".folio-hero").boundingBox();
    const seam = Math.round(head.y + head.height);
    const x = Math.ceil(head.x);
    const clip = {
      x,
      y: seam - 3,
      width: Math.floor(head.x + head.width) - x,
      height: 8,
    };
    const seamPixels = await page.screenshot({ clip, scale: "css" });
    const { data, info } = await sharp(seamPixels)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixel = (x, y) =>
      data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 3);
    const left = pixel(5, 1);
    const right = pixel(info.width - 6, 1);
    assert.ok(
      left.every((channel, index) => Math.abs(channel - right[index]) <= 2),
      "the divider terminals match"
    );
    assert.ok(left[0] > 75, "the terminals are visible");
    const stem = Math.round(
      (width <= 800 ? hero.x + hero.width - 1 : tag.x + tag.width / 2) - x
    );
    for (let row = 3; row < 7; row++) {
      assert.ok(
        [-2, -1, 0, 1].some((offset) => {
          const [r, g, b] = pixel(stem + offset, row);
          return r > 90 && r > 1.7 * g && r > 1.7 * b;
        }),
        `cord does not meet the masthead at ${width}px (row ${row})`
      );
    }
    await page.close();
    console.log(
      `${width}px: matched terminals and continuous cord at the divider`
    );
  }
} finally {
  await browser.close();
}
