import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { browserArtifacts } from "./artifacts.mjs";
import { underlineFits } from "./nav-underline.mjs";

const origin = process.env.PHASE12_URL || "http://localhost:3000";

const output = browserArtifacts("stage-c-fixes-2");
const routes = [
  ["/archive", "archive"],
  ["/operations", "operations"],
  ["/projects", "gadgets"],
  ["/about", "about"],
  ["/members", "members"],
  ["/about#d-mail", "d-mail"],
];
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 980 },
  reducedMotion: "no-preference",
});
const page = await context.newPage();
page.setDefaultTimeout(8000);
const badge = page.getByRole("button", {
  name: "Reading settings",
  exact: true,
});
const panel = page.getByRole("dialog", { name: "Reading settings" });
const masthead = page.locator(".folio-head");

async function capture(name, target = page) {
  await target.screenshot({
    path: resolve(output, name + ".png"),
    animations: "disabled",
  });
}

async function checkPanel(width) {
  const placement = await panel.evaluate((dialog) => {
    const head = document.querySelector(".folio-head").getBoundingClientRect();
    const badge = document
      .querySelector(".masthead-field .lab-badge")
      .getBoundingClientRect();
    const label = document
      .querySelector(".masthead-field .field-label")
      .getBoundingClientRect();
    const sheet = dialog.getBoundingClientRect();
    const style = getComputedStyle(dialog);
    return {
      target: badge.width,
      order: badge.left >= label.right,
      below: sheet.top >= badge.bottom && sheet.top >= head.bottom,
      flush: Math.abs(sheet.right - badge.right) < 1,
      width: sheet.width,
      overflow: document.documentElement.scrollWidth > innerWidth,
      scrollReserve: Math.max(
        innerWidth - sheet.right,
        parseFloat(style.paddingRight)
      ),
      playerClear: sheet.left >= 380 || innerHeight - sheet.bottom >= 70,
    };
  });
  assert.equal(placement.target, 44);
  assert.equal(placement.order, true);
  assert.equal(placement.below, true);
  assert.equal(placement.overflow, false);
  assert.ok(placement.scrollReserve >= 28);
  assert.ok(placement.playerClear);
  if (width > 800) {
    assert.equal(placement.flush, true, JSON.stringify(placement));
    assert.equal(placement.width, 360);
  } else {
    assert.ok(placement.width >= width - 17);
  }
}

try {
  await page.goto(origin);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1919, 1280, 390]) {
    await page.setViewportSize({ width, height: 980 });
    await page.waitForFunction((width) => innerWidth === width, width);
    await badge.click();
    await panel.waitFor();
    await panel.evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished))
    );
    await checkPanel(width);
    if (width !== 390) await capture("home-settings-" + width);
    await page.keyboard.press("Escape");
    await page
      .locator("dialog[data-closing=true]")
      .waitFor({ state: "attached" });
    await panel.waitFor({ state: "detached" });
  }

  for (const size of [85, 100, 140]) {
    await page.evaluate((size) => {
      const previous = JSON.parse(
        localStorage.getItem("abyzz:reading") || "{}"
      );
      localStorage.setItem(
        "abyzz:reading",
        JSON.stringify({ ...previous, size })
      );
    }, size);
    for (const [path, name] of routes) {
      const nav = page.getByRole("navigation", { name: "Primary" });
      if (name === "d-mail")
        await nav.getByRole("link", { name: /D-Mail/ }).click();
      else await page.goto(new URL(path, origin).href);
      await page.waitForURL((url) => url.pathname + url.hash === path);
      await page.evaluate(() => document.fonts.ready);
      const link = nav.locator(`[href="${path}"][aria-current="page"]`);
      await link.waitFor();
      await page.waitForFunction(
        (size) =>
          document.documentElement.style.getPropertyValue("--text-scale") ===
          String(size / 100),
        size
      );
      await page.waitForFunction(underlineFits, await link.elementHandle());
      if (size === 100) await capture("masthead-" + name, masthead);
    }
    console.log("All six underline-to-label checks passed at", size + "%");
  }

  const angles = await browser.newPage({
    deviceScaleFactor: 3,
    viewport: { width: 1280, height: 980 },
    reducedMotion: "no-preference",
  });
  await angles.addInitScript(() =>
    sessionStorage.setItem("abyzz:boot-seen", "1")
  );
  await angles.goto(origin);
  const angleBadge = angles.locator(".lab-badge");
  const gear = angleBadge.locator(".badge-gear");
  await angles.waitForFunction(
    () => document.querySelector(".badge-gear")?.getAnimations().length > 0
  );
  const staticParts = [];
  const movingParts = [];
  for (const [degrees, clock] of [
    [0, 0],
    [90, 6000],
  ]) {
    const state = await gear.evaluate(async (part, position) => {
      const spin = part
        .getAnimations()
        .find((animation) => animation.animationName === "badge-idle");
      assertSpin(spin);
      function assertSpin(animation) {
        if (!animation || animation.effect.getTiming().duration !== 24000)
          throw new Error("idle spin is not 24 seconds");
      }
      spin.pause();
      await spin.ready;
      spin.currentTime = position;
      const matrix = (element) => {
        const { a, b, c, d, e, f } = element.getCTM();
        return [a, b, c, d, e, f];
      };
      const wording = part.closest("svg");
      return {
        gear: matrix(part),
        still: [...wording.querySelectorAll("path,use")]
          .filter((element) => !part.contains(element))
          .map(matrix),
      };
    }, clock);
    staticParts.push(state.still);
    movingParts.push(state.gear);
    await angleBadge.screenshot({
      path: resolve(output, "badge-gear-" + degrees + ".png"),
    });
  }
  assert.deepEqual(staticParts[0], staticParts[1]);
  assert.notDeepEqual(movingParts[0], movingParts[1]);
  for (const axis of [4, 5]) {
    assert.ok(
      Math.abs(movingParts[0][axis] - movingParts[1][axis]) < 0.001,
      "gear pivots at the reference centre"
    );
  }
  await angles.reload();
  await angleBadge.hover();
  await angles.waitForFunction(
    () =>
      document.querySelector(".badge-gear").getAnimations()[0]?.playbackRate ===
      3
  );
  await angleBadge.click();
  await angles.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".badge-gear")).getPropertyValue(
        "--badge-turn"
      ) === "90deg"
  );
  await angles.keyboard.press("Escape");
  await angles.locator(".settings-panel").waitFor({ state: "detached" });
  await angles.mouse.move(10, 120);
  await angleBadge.focus();
  await angles.waitForFunction(
    () =>
      document.querySelector(".badge-gear").getAnimations()[0]?.playbackRate ===
      3
  );
  await angles
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: /Experiments/ })
    .click();
  await angles.waitForURL("**/operations");
  await angles.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".badge-gear")).getPropertyValue(
        "--badge-turn"
      ) === "135deg"
  );
  await angles.emulateMedia({ reducedMotion: "reduce" });
  await angles.waitForFunction(
    () => document.querySelector(".badge-gear").getAnimations().length === 0
  );
  console.log(
    "Badge artwork, stationary outer geometry, idle and faster spin, press and route turns, and reduced motion passed"
  );
} finally {
  await browser.close();
}
