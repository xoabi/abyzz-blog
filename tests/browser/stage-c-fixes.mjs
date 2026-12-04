import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const output = resolve("docs/reference/diffs/stage-c-fixes");
const route = "/operations/example-operation";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  reducedMotion: "no-preference",
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
page.setDefaultTimeout(8000);
const badge = page.getByRole("button", {
  name: "Reading settings",
  exact: true,
});
const drawer = page.getByRole("dialog", { name: "Reading settings" });
const column = page.locator("[data-entry-column]");
async function fonts() {
  await page.evaluate(() => document.fonts.ready);
}
async function screenshot(name) {
  await page.screenshot({
    path: resolve(output, name + ".png"),
    animations: "disabled",
    fullPage: name.startsWith("operation-"),
  });
}
async function navigate(path) {
  const url = new URL(path, origin);
  const previous = new URL(page.url());
  const response = await page.goto(url.href);
  if (!url.hash || url.pathname !== previous.pathname) {
    assert.equal(response?.status(), 200, path);
  }
  await fonts();
}

try {
  await navigate(route);
  const reference = await readFile("docs/reference/badge.svg", "utf8");
  const paths = [...reference.matchAll(/<path\b[^>]*?\bd="([^"]+)"/g)].map(
    (match) => match[1]
  );
  assert.deepEqual(
    await badge
      .locator("svg path")
      .evaluateAll((list) => list.map((path) => path.getAttribute("d"))),
    paths
  );
  for (const width of [1920, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: width === 1280 ? 980 : 1080 });
    await page.waitForFunction((width) => innerWidth === width, width);
    await fonts();
    const toc = page.getByRole("navigation", { name: "On this page" });
    const meter = page.locator("#overview .record-meter");
    await toc.waitFor();
    const info = await page.evaluate(() => {
      const prose = document
        .querySelector("[data-entry-column]")
        .getBoundingClientRect();
      const margin = document
        .querySelector("[aria-label='Annotations and provenance']")
        .getBoundingClientRect();
      const toc = document
        .querySelector("[aria-label='On this page']")
        .getBoundingClientRect();
      const meter = document
        .querySelector("#overview .record-meter")
        .getBoundingClientRect();
      const title = document
        .querySelector("#overview h1")
        .getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        three: toc.right <= prose.left && prose.right <= margin.left,
        inline: margin.top >= prose.bottom,
        meterRight: meter.left >= title.right,
      };
    });
    assert.equal(info.overflow, false, width);
    assert.equal(width >= 1100 ? info.three : info.inline, true, width);
    assert.ok(
      info.meterRight,
      "the meter stays to the right of the title at " + width
    );
    if (width < 1100) {
      const toggle = toc.getByRole("button", { name: "On this page" });
      await toggle.click();
      assert.equal(await toggle.getAttribute("aria-expanded"), "true");
      await toc.getByRole("link", { name: "Objective" }).waitFor();
      await toggle.click();
    }
    await meter.waitFor();
    if (width === 1920 || width === 1280)
      await screenshot("operation-" + width);
    console.log("Entry layout", width, "passed");
  }

  await page.setViewportSize({ width: 1920, height: 1080 });
  await badge.click();
  await drawer.waitFor();
  await screenshot("settings-open");
  const widths = [];
  for (const [label, measure] of [
    ["Narrow", "54ch"],
    ["Standard", "66ch"],
    ["Wide", "80ch"],
  ]) {
    await drawer.getByRole("button", { name: label, exact: true }).click();
    await page.waitForFunction(
      (value) =>
        document.documentElement.style.getPropertyValue("--measure") === value,
      measure
    );
    widths.push(
      await column.evaluate((el) => el.getBoundingClientRect().width)
    );
  }
  assert.ok(
    widths[0] + 20 < widths[1] && widths[1] + 20 < widths[2],
    JSON.stringify(widths)
  );
  await page.keyboard.press("Escape");
  await page
    .locator("dialog[data-closing=true]")
    .waitFor({ state: "attached" });
  await drawer.waitFor({ state: "detached" });
  assert.equal(
    await badge.evaluate((el) => document.activeElement === el),
    true
  );
  await badge.click();
  await page.mouse.click(980, 540);
  await drawer.waitFor({ state: "detached" });
  assert.equal(
    await badge.evaluate((el) => document.activeElement === el),
    true
  );
  await badge.click();
  await page.locator(".folio-brand").focus();
  await drawer.waitFor({ state: "detached" });
  await badge.click();
  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: /Gadgets/ })
    .click();
  await page.waitForURL("**/projects");
  await drawer.waitFor({ state: "detached" });
  console.log("Panel dismissal and three measured column widths", widths);

  await navigate(route);
  const copy = page.getByRole("button", { name: "Copy code", exact: true });
  await copy.click();
  await page.getByRole("button", { name: "Copied", exact: true }).waitFor();
  assert.equal(
    (await page.evaluate(() => navigator.clipboard.readText())).replaceAll(
      "\r\n",
      "\n"
    ),
    await page.locator("pre").textContent()
  );
  await screenshot("copied");
  await copy.waitFor();
  await page.evaluate(() =>
    Object.defineProperty(navigator.clipboard, "writeText", {
      value: () => Promise.reject(new Error("denied")),
    })
  );
  await copy.click();
  await page
    .getByRole("button", { name: "Copy failed", exact: true })
    .waitFor();
  await copy.waitFor();

  // The sample is short. Append test text below the real content in this tab
  // so the requested deep scroll offsets are reachable without changing MDX.
  await page.evaluate(() => {
    const prose = document.querySelector("[data-entry-prose]");
    for (let index = 0; index < 28; index++) {
      const paragraph = document.createElement("p");
      paragraph.textContent =
        "Scroll fixture text. The sticky masthead should cover this completely when it passes behind the navigation.";
      prose.append(paragraph);
    }
    scrollTo(0, 0);
  });
  await page.waitForFunction(() => scrollY === 0);
  const expanded = await page
    .locator(".folio-head")
    .evaluate((el) => el.getBoundingClientRect().height);
  for (const top of [600, 1200, "bottom"]) {
    await page.evaluate(
      (y) =>
        scrollTo(
          0,
          typeof y === "number" ? y : document.documentElement.scrollHeight
        ),
      top
    );
    await page.waitForFunction(
      (y) =>
        typeof y === "number"
          ? scrollY === y
          : scrollY + innerHeight >= document.documentElement.scrollHeight - 2,
      top
    );
    await page.waitForFunction(
      (expanded) =>
        document.querySelector(".folio-head").getBoundingClientRect().height <
        expanded - 12,
      expanded
    );
    const leaks = await page.evaluate(() => {
      const head = document.querySelector(".folio-head");
      const box = head.getBoundingClientRect(),
        painting = [];
      const walker = document.createTreeWalker(
        document.querySelector("#main-content"),
        NodeFilter.SHOW_TEXT
      );
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          const left = Math.max(rect.left, box.left),
            right = Math.min(rect.right, box.right);
          const top = Math.max(rect.top, box.top),
            bottom = Math.min(rect.bottom, box.bottom);
          if (right <= left || bottom <= top) continue;
          const first = document.elementFromPoint(
            (left + right) / 2,
            (top + bottom) / 2
          );
          if (first?.closest("#main-content"))
            painting.push(node.textContent.trim());
        }
      }
      return { painting, background: getComputedStyle(head).backgroundColor };
    });
    assert.deepEqual(leaks.painting, []);
    assert.equal(leaks.background, "rgb(12, 10, 9)");
    console.log("Opaque condensed masthead at scroll", top);
  }
  assert.equal(
    await page
      .getByRole("navigation", { name: "On this page" })
      .locator("[aria-current=location]")
      .innerText(),
    "Example command"
  );

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForFunction(() => innerWidth === 390 && scrollY === 0);
  await page.waitForFunction(() => {
    const slot = document.querySelector(".masthead-slot");
    return (
      Number(getComputedStyle(slot).getPropertyValue("--masthead-progress")) ===
      0
    );
  });
  const mobile = await page.evaluate(() => ({
    masthead: document.querySelector(".folio-head").getBoundingClientRect()
      .height,
    article: document.querySelector("#main-content").getBoundingClientRect()
      .top,
  }));
  await page.evaluate(() => scrollTo(0, 600));
  await page.waitForFunction(
    (height) =>
      document.querySelector(".folio-head").getBoundingClientRect().height <
      height - 10,
    mobile.masthead
  );
  const articleTop = await page
    .locator("#main-content")
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  assert.ok(
    Math.abs(articleTop - mobile.article) < 1,
    "mobile condensation shifted the article"
  );

  await page.setViewportSize({ width: 1280, height: 980 });
  const routes = [
    ["/archive", "archive"],
    ["/operations", "operations"],
    ["/projects", "gadgets"],
    ["/about", "about"],
    ["/about#d-mail", "d-mail"],
  ];
  for (const size of [85, 100, 140]) {
    await page.evaluate((size) => {
      const value = JSON.parse(localStorage.getItem("abyzz:reading") || "{}");
      localStorage.setItem("abyzz:reading", JSON.stringify({ ...value, size }));
    }, size);
    for (const [path, name] of routes) {
      const nav = page.getByRole("navigation", { name: "Primary" });
      if (name === "d-mail") {
        await nav.getByRole("link", { name: /D-Mail/ }).click();
        await page.waitForURL("**/about#d-mail");
      } else {
        await navigate(path);
      }
      const active = nav.locator("[aria-current=page]");
      await active.waitFor();
      await page.waitForFunction(
        (path) =>
          document
            .querySelector(".folio-nav [aria-current=page]")
            ?.getAttribute("href") === path,
        path
      );
      await page.waitForFunction((size) => {
        const nav = document.querySelector(".folio-nav");
        const a = nav
          .querySelector("[aria-current=page]")
          ?.getBoundingClientRect();
        const b = nav.querySelector(".nav-marker").getBoundingClientRect();
        return (
          document.documentElement.style.getPropertyValue("--text-scale") ===
            String(size / 100) &&
          a &&
          Math.abs(a.left - b.left) <= 1 &&
          Math.abs(a.right - b.right) <= 1
        );
      }, size);
      await nav.screenshot({
        path: resolve(output, `nav-${name}-${size}.png`),
        animations: "disabled",
      });
    }
  }
  console.log("15 nav link and underline geometry checks passed");
} finally {
  await browser.close();
}
