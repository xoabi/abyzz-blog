import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const repetitions = Number(process.env.FONT_TRACE_RUNS || 3);

async function trace({ width, delay = false, route = false }) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  try {
    const initial = await context.request.get(origin);
    const html = await initial.text();
    const fonts = Array.from(
      html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g),
      ([, url]) => url
    );
    const uiPreloads = fonts.filter((url) => !url.includes("garamond"));
    assert.equal(uiPreloads.length, 1, "Only one UI font is preloaded");
    const [latin] = uiPreloads;
    assert.match(latin, /\/(?:handjet|tiny5)[-_]latin[^/]*\.woff2$/);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });

    let releaseFont;
    const fontGate = new Promise((resolve) => {
      releaseFont = resolve;
    });
    if (delay) {
      await page.route(new URL(latin, origin).href, async (request) => {
        await fontGate;
        await request.continue();
      });
    }
    await page.addInitScript(() => {
      window.fontLayoutShifts = [];
      new PerformanceObserver((entries) => {
        for (const entry of entries.getEntries()) {
          if (!entry.hadRecentInput)
            window.fontLayoutShifts.push({
              time: entry.startTime,
              value: entry.value,
            });
        }
      }).observe({ type: "layout-shift", buffered: true });
      window.fontLayoutSnapshot = () =>
        [
          ".folio-brand",
          ".folio-nav",
          ".folio-content",
          ".evidence-tag",
          ".folio-footer",
        ].map((selector) => {
          const node = document.querySelector(selector);
          if (!node) return null;
          const { x, y, width, height } = node.getBoundingClientRect();
          return [x, y, width, height];
        });
    });
    const events = [];
    cdp.on("Tracing.dataCollected", ({ value }) => events.push(...value));
    const completed = new Promise((resolve) =>
      cdp.once("Tracing.tracingComplete", resolve)
    );
    if (route) {
      await page.goto(origin);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(
        () => !document.documentElement.hasAttribute("data-folio-boot")
      );
      await page.getByRole("link", { name: /Experiments/ }).hover();
    }
    await cdp.send("Tracing.start", {
      categories:
        "devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing,loading",
    });
    let change = 0;
    if (route) {
      await page.getByRole("link", { name: /Experiments/ }).click();
      await page.waitForURL("**/operations");
    } else {
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      if (delay) {
        await page.waitForFunction(
          () =>
            performance.getEntriesByName("first-contentful-paint").length > 0
        );
        const before = await page.evaluate(() => {
          performance.mark("handjet-release");
          return window.fontLayoutSnapshot();
        });
        releaseFont();
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve())
              )
            )
        );
        const after = await page.evaluate(() => {
          performance.mark("handjet-settled");
          return window.fontLayoutSnapshot();
        });
        change = Math.max(
          0,
          ...before.flatMap((rect, index) =>
            rect && after[index]
              ? rect.map((value, edge) => Math.abs(value - after[index][edge]))
              : []
          )
        );
      }
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);
    await cdp.send("Tracing.end");
    await completed;
    const main = events.find(
      (event) =>
        event.name === "thread_name" &&
        event.args?.name === "CrRendererMain" &&
        events.some(
          ({ name, pid, tid }) =>
            name === "Layout" && pid === event.pid && tid === event.tid
        )
    );
    assert.ok(main, "Chrome traced the renderer main thread");
    const thread = events.filter(
      ({ tid, pid }) => tid === main.tid && pid === main.pid
    );
    const layouts = thread.filter(({ name, dur }) => name === "Layout" && dur);
    const tasks = thread.filter(({ name, dur }) => name === "RunTask" && dur);
    const layoutTasks = tasks.filter((task) =>
      layouts.some(({ ts }) => ts >= task.ts && ts < task.ts + task.dur)
    );
    const ms = (items) =>
      Number((Math.max(0, ...items.map(({ dur }) => dur)) / 1000).toFixed(1));
    const release = thread.find(({ name }) => name === "handjet-release")?.ts;
    const settled = thread.find(({ name }) => name === "handjet-settled")?.ts;
    const timings = await page.evaluate(() => ({
      shifts: window.fontLayoutShifts,
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
    }));
    let cls = 0;
    let sessionValue = 0;
    let first = -Infinity;
    let last = -Infinity;
    for (const { time, value } of timings.shifts) {
      if (time - last >= 1000 || time - first >= 5000) {
        first = time;
        sessionValue = 0;
      }
      last = time;
      sessionValue += value;
      cls = Math.max(cls, sessionValue);
    }
    return {
      maxTask: ms(tasks),
      layoutTask: ms(layoutTasks),
      layout: ms(layouts),
      fcp: timings.fcp,
      cls: Number(cls.toFixed(5)),
      geometryDelta: Number(change.toFixed(2)),
      ...(delay && {
        swapLayoutTask: ms(
          layoutTasks.filter(({ ts }) => ts >= release && ts < settled)
        ),
      }),
    };
  } finally {
    await context.close();
  }
}

try {
  for (let run = 0; run < repetitions; run++) {
    for (const scenario of [
      { width: 1280 },
      { width: 390 },
      { width: 1280, delay: true },
      { width: 390, delay: true },
      { width: 1280, route: true },
    ]) {
      const result = await trace(scenario);
      if (scenario.delay) {
        assert.ok(
          result.cls <= 0.002,
          "Handjet swap keeps home CLS at or below 0.002"
        );
        assert.ok(
          result.geometryDelta <= 4,
          "Handjet swap keeps shell geometry stable"
        );
      }
      console.log(JSON.stringify({ ...scenario, ...result }));
    }
  }
} finally {
  await browser.close();
}
