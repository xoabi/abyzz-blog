import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import {
  READING_DEFAULTS,
  READING_SETTINGS_KEY as key,
} from "../../lib/reading-settings.ts";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const output = resolve("docs/reference/diffs/stage-c/matrix");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});

async function checkGeometry(page) {
  const issues = await page.evaluate(() => {
    const errors = [];
    const root = document.documentElement;
    const bounds = (selector) =>
      document.querySelector(selector).getBoundingClientRect();
    if (root.scrollWidth > innerWidth) errors.push("document overflow");

    const panel = document.querySelector(".settings-panel[open]");
    if (panel) {
      const box = panel.getBoundingClientRect();
      const badge = bounds(".lab-badge");
      if (
        box.left < 0 ||
        box.right > innerWidth ||
        box.top < 0 ||
        box.bottom > innerHeight
      )
        errors.push("panel outside viewport");
      if (
        box.left < badge.right &&
        box.right > badge.left &&
        box.top < badge.bottom &&
        box.bottom > badge.top
      )
        errors.push("panel collides with badge");
      if (panel.scrollWidth > panel.clientWidth)
        errors.push("panel text clips horizontally");
      for (const row of panel.querySelectorAll(".settings-switch-row")) {
        if (
          row.firstElementChild.getBoundingClientRect().right >
          row.lastElementChild.getBoundingClientRect().left
        )
          errors.push("switch label and control overlap");
      }
      for (const group of panel.querySelectorAll(".settings-options")) {
        for (const child of group.children) {
          if (
            child.scrollWidth > child.clientWidth ||
            child.scrollHeight > child.clientHeight
          )
            errors.push("key text clips: " + child.textContent);
        }
      }
    }

    for (const selector of [
      ".folio-nav a",
      ".tag-paper p",
      ".prose-content p",
      ".settings-preview",
    ]) {
      for (const item of document.querySelectorAll(selector)) {
        if (!item.getClientRects().length) continue;
        if (item.scrollWidth > item.clientWidth)
          errors.push("overflow in " + selector);
        const range = document.createRange();
        range.selectNodeContents(item);
        const outer = item.getBoundingClientRect();
        if (
          [...range.getClientRects()].some(
            (box) => box.right > outer.right + 1 || box.left < outer.left - 1
          )
        )
          errors.push("text outside " + selector);
      }
    }
    const lead = document.querySelector(".folio-lead");
    const stub = document.querySelector(".stub");
    if (
      lead &&
      stub &&
      lead.getBoundingClientRect().bottom >= stub.getBoundingClientRect().top
    )
      errors.push("lead overlaps the stub");
    return errors;
  });
  assert.deepEqual(issues, []);
}

try {
  for (const width of [320, 390, 768, 1280, 1920]) {
    for (const size of [85, 100, 140]) {
      const page = await browser.newPage({
        viewport: { width, height: 980 },
        reducedMotion: "reduce",
      });
      const preferences = {
        ...READING_DEFAULTS,
        size,
        leading: 1.9,
        tracking: 0.06,
        paragraphGap: 2,
        width: "Wide",
        bold: true,
      };
      await page.addInitScript(
        ({ key, preferences }) =>
          localStorage.setItem(key, JSON.stringify(preferences)),
        { key, preferences }
      );
      for (const [name, path] of [
        ["home", "/"],
        ...(process.env.PHASE12_PUBLISHED_FIXTURE
          ? [["post", "/archive/example-note"]]
          : []),
      ]) {
        await page.goto(new URL(path, origin).href);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(
          (size) =>
            document.documentElement.style.getPropertyValue("--text-scale") ===
            String(size / 100),
          size
        );
        if (name === "post") {
          await page.waitForFunction(
            (expected) => {
              const content = document.querySelector(".prose-content");
              return (
                content &&
                parseFloat(getComputedStyle(content).fontSize).toFixed(2) ===
                  expected &&
                getComputedStyle(content).fontWeight === "700"
              );
            },
            ((21 * size) / 100).toFixed(2)
          );
          const prose = page.locator(".prose-content:visible");
          assert.equal(
            await prose.evaluate((el) =>
              parseFloat(getComputedStyle(el).fontSize).toFixed(2)
            ),
            ((21 * size) / 100).toFixed(2)
          );
          assert.equal(
            await prose.evaluate((el) => getComputedStyle(el).fontWeight),
            "700"
          );
        }
        await checkGeometry(page);
        await page
          .getByRole("button", { name: "Reading settings", exact: true })
          .click();
        await page.locator(".settings-panel[open]").waitFor();
        await checkGeometry(page);
        await page.screenshot({
          path: resolve(output, `${name}-${width}-${size}.png`),
          animations: "disabled",
        });
      }
      await page.close();
      console.log(
        width,
        size + "%",
        "maximum line, letter, and paragraph spacing passed"
      );
    }
  }

  const context = await browser.newContext();
  const page = await context.newPage();
  const peer = await context.newPage();
  await page.goto(origin);
  await peer.goto(origin);
  const badge = page.getByRole("button", {
    name: "Reading settings",
    exact: true,
  });
  await badge.focus();
  await page.keyboard.press("Enter");
  assert.equal(await badge.getAttribute("aria-expanded"), "true");
  assert.equal(
    await page.evaluate(() =>
      document.activeElement.getAttribute("aria-label")
    ),
    "Close"
  );

  await page.getByRole("button", { name: "Increase text size" }).click();
  await page.getByRole("button", { name: "Beta red" }).click();
  await page.getByRole("switch", { name: "Reduced motion" }).click();
  await page.getByRole("switch", { name: "Background art" }).click();
  await page.getByRole("switch", { name: "Sound", exact: true }).click();
  await peer.waitForFunction(() => {
    const { dataset, style } = document.documentElement;
    return (
      dataset.field === "Beta" &&
      dataset.readingMotion === "reduce" &&
      dataset.backgroundArt === "off" &&
      style.getPropertyValue("--text-scale") === "1.05" &&
      localStorage.getItem("abyzz:sound") === "on"
    );
  });
  await page.keyboard.press("Escape");
  await page.waitForFunction(() =>
    document.activeElement.classList.contains("lab-badge")
  );
  assert.equal(await badge.getAttribute("aria-expanded"), "false");
  await page.reload();
  await page.waitForFunction(
    () => document.documentElement.dataset.field === "Beta"
  );
  await badge.click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await peer.waitForFunction(
    () =>
      document.documentElement.dataset.field === "Alpha" &&
      localStorage.getItem("abyzz:sound") === "off"
  );
  console.log(
    "PASS keyboard focus return, reload persistence, cross-tab sync, and reset"
  );
} finally {
  await browser.close();
}
