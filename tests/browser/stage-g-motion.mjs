import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});

async function setup(page, reduced) {
  await page.addInitScript((reduced) => {
    localStorage.setItem("abyzz:reading", JSON.stringify({ cursor: true, reduced }));
    window.folioAnimations = [];
    window.folioTransitionCount = 0;
    window.folioTransitions = [];
    document.addEventListener("animationstart", (event) => {
      window.folioAnimations.push(event.animationName);
    });
    const start = document.startViewTransition;
    if (start)
      document.startViewTransition = function (...args) {
        const timing = { start: performance.now(), end: null };
        window.folioTransitions.push(timing);
        const transition = start.apply(document, args);
        void transition.ready.then(
          () => window.folioTransitionCount++,
          () => {}
        );
        void transition.finished.then(
          () => {
            timing.end = performance.now();
          },
          () => {
            timing.end = performance.now();
          }
        );
        return transition;
      };
  }, reduced);
}

function animationNames(page) {
  return page.evaluate(() => {
    const name = (selector, pseudo) =>
      getComputedStyle(document.querySelector(selector), pseudo).animationName;
    return {
      gear: name(".badge-gear"),
      wallpaper: name(".wallpaper-center", "::before"),
      reveal: name(".entry-index li > .belt-static"),
      flicker: name(".tube-bloom"),
      equaliser: name(".lab-player-equaliser i"),
    };
  });
}

async function checkReduced(page, source) {
  await page.goto(origin);
  await page.waitForFunction(
    () => document.documentElement.dataset.readingMotion
  );
  await page.evaluate(() => {
    const list = document
      .querySelector(".entry-index")
      .appendChild(document.createElement("ol"));
    list.innerHTML = '<li><div class="belt-static">Reveal fixture</div></li>';
    document.querySelector(".lab-player").dataset.playing = "true";
  });
  assert.deepEqual(
    await animationNames(page),
    {
      gear: "none",
      wallpaper: "none",
      reveal: "none",
      flicker: "none",
      equaliser: "none",
    },
    source
  );
  assert.equal(
    await page.locator("html").getAttribute("data-folio-boot"),
    null
  );
  await page.mouse.move(340, 240);
  assert.equal(
    await page.locator(".worldline-trace").getAttribute("data-active"),
    "false"
  );
  await page.getByRole("button", { name: /^Switch meter/ }).click();
  assert.equal(
    await page.locator(".divergence-meter").getAttribute("data-scrambling"),
    "false"
  );
  await page.locator(".stub").hover();
  const arrow = page.locator(".stub span").last();
  await page.mouse.down();
  assert.equal(
    await arrow.evaluate((item) => getComputedStyle(item).transform),
    "none"
  );
  await page.mouse.up();
  await page.waitForURL("**/notes");
  await page.waitForFunction(
    () => !document.querySelector("[data-worldline-enter]")
  );
  assert.equal(await page.evaluate(() => window.folioTransitionCount), 0);
  assert.equal(
    await page
      .locator(".folio-nav [aria-current] .index-number")
      .evaluate((item) => getComputedStyle(item).animationName),
    "none"
  );
  console.log(
    source +
      ": boot, routes, wallpaper, reveals, gear, cursor, equaliser, scramble, flicker, ROND and tear disabled"
  );
}

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await setup(page, false);
  await page.goto(origin);
  await page.waitForFunction(
    () => sessionStorage.getItem("abyzz:boot-seen") === "1"
  );
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.hasAttribute("data-folio-boot") ||
        window.folioAnimations.includes("boot-gear")
    )
  );
  await page.keyboard.press("Shift");
  assert.equal(
    await page.locator("html").getAttribute("data-folio-boot"),
    null
  );
  await page.reload();
  await page.waitForFunction(
    () => document.documentElement.dataset.readingMotion
  );
  assert.equal(
    await page.locator("html").getAttribute("data-folio-boot"),
    null
  );
  await page.evaluate(() => {
    const list = document
      .querySelector(".entry-index")
      .appendChild(document.createElement("ol"));
    list.innerHTML = '<li><div class="belt-static">Reveal fixture</div></li>';
    document.querySelector(".lab-player").dataset.playing = "true";
  });
  assert.deepEqual(await animationNames(page), {
    gear: "badge-idle",
    wallpaper: "drift-wallpaper",
    reveal: "reveal-index",
    flicker: "tube-ignite",
    equaliser: "lab-level",
  });
  await page.mouse.move(340, 240);
  await page.waitForFunction(
    () => document.querySelector(".worldline-trace").dataset.active === "true"
  );
  const stub = page.locator(".stub").first();
  await stub.hover();
  await page.mouse.down();
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".stub span:last-child"))
        .transform !== "none"
  );
  await page.mouse.up();
  await page.waitForURL("**/notes");
  await page.waitForFunction(() => window.folioTransitionCount > 0);
  await page.close();

  const clicked = await browser.newPage();
  await setup(clicked, false);
  await clicked.goto(origin);
  await clicked.waitForFunction(
    () => sessionStorage.getItem("abyzz:boot-seen") === "1"
  );
  await clicked.locator("h1").click();
  assert.equal(
    await clicked.locator("html").getAttribute("data-folio-boot"),
    null
  );
  await clicked.close();

  const os = await browser.newPage({ reducedMotion: "reduce" });
  await setup(os, false);
  await checkReduced(os, "OS preference");
  await os.close();
  const reading = await browser.newPage();
  await setup(reading, true);
  await checkReduced(reading, "Reading preference");
  await reading.close();

  const traced = await browser.newPage();
  await setup(traced, false);
  const session = await traced.context().newCDPSession(traced);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await traced.goto(origin);
  await traced.waitForFunction(
    () => document.documentElement.dataset.readingMotion
  );
  await traced.evaluate(() => document.fonts.ready);
  await traced.waitForFunction(
    () => !document.documentElement.hasAttribute("data-folio-boot")
  );
  const experiments = traced.getByRole("link", { name: /Experiments/ }).first();
  await experiments.hover();
  await traced.evaluate(() => {
    window.transitionTasks = [];
    new PerformanceObserver((list) => {
      for (const { duration, startTime } of list.getEntries())
        window.transitionTasks.push({ duration, startTime });
    }).observe({ type: "longtask" });
  });
  await experiments.click();
  await traced.waitForURL("**/experiments");
  await traced.waitForFunction(
    () => window.folioTransitionCount > 0 && window.folioTransitions.at(-1)?.end
  );
  const results = await traced.evaluate(() => {
    const { start, end } = window.folioTransitions.at(-1);
    return {
      transition: window.transitionTasks
        .filter(
          ({ startTime, duration }) =>
            startTime < end && startTime + duration > start
        )
        .map(({ duration }) => duration),
      beforeAnimation: window.transitionTasks
        .filter(({ startTime, duration }) => startTime + duration <= start)
        .map(({ duration }) => duration),
    };
  });
  console.log("4× CPU main-frame trace (ms)", results);
  assert.deepEqual(results.transition, [], "4× CPU transition long tasks (ms)");
} finally {
  await browser.close();
}
