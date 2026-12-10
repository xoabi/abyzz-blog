import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import axe from "axe-core";
import { FLAG_SHAPE } from "../../lib/flags.ts";

export async function verifyHomeLedgers(browser, origin, hiddenSlug) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type()))
      errors.push(message.text());
  });
  try {
    await page.addInitScript(() => {
      window.homeShifts = [];
      new PerformanceObserver((list) =>
        list.getEntries().forEach((entry) => {
          if (!entry.hadRecentInput) window.homeShifts.push(entry.value);
        })
      ).observe({ type: "layout-shift", buffered: true });
    });
    const source = await (await page.request.get(origin)).text();
    assert.doesNotMatch(
      source,
      /DEMO_CTF|invented-answer-726|invented body text marker|Hidden fixture/
    );
    assert.ok(
      !source.includes(hiddenSlug),
      "production shuffle pool excludes the draft"
    );
    const experiments = page.locator(".home-experiments:visible");
    const rows = () =>
      experiments
        .locator("li > a")
        .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(origin);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done))
      );
    });
    const cls = await page.evaluate(() =>
      window.homeShifts.reduce((sum, value) => sum + value, 0)
    );
    assert.ok(cls <= 0.02, "default-size home initial CLS: " + cls);
    await page.evaluate(() => {
      localStorage.setItem("abyzz:reading", JSON.stringify({ size: 140 }));
    });
    let daily;
    for (const width of [1919, 1440, 1280, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(origin);
      await page.waitForFunction(
        () =>
          document.documentElement.style.getPropertyValue("--text-scale") ===
          "1.4"
      );
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator(".home-ledger").count(), 2);
      assert.equal(
        await page.getByRole("heading", { name: "Latest notes" }).count(),
        1
      );
      assert.equal(
        await page.locator(".home-ledger").first().locator("li > a").count(),
        3
      );
      assert.equal(
        await page
          .locator(".home-ledger")
          .first()
          .locator(".stance-stamp")
          .count(),
        3
      );
      assert.equal(
        await page
          .getByRole("link", { name: "All notes", exact: true })
          .getAttribute("href"),
        "/notes"
      );
      assert.equal(
        await page
          .getByRole("link", { name: "All experiments", exact: true })
          .getAttribute("href"),
        "/experiments"
      );
      assert.doesNotMatch(
        await page.locator("main:visible").innerText(),
        FLAG_SHAPE
      );
      assert.doesNotMatch(
        await page.locator("main:visible").innerText(),
        /\b\d{4}-\d{2}-\d{2}\b/
      );
      const selected = await rows();
      assert.equal(selected.length, 3);
      daily ??= selected;
      assert.deepEqual(
        selected,
        daily,
        "initial rows are identical across clients and widths"
      );
      const geometry = await page.evaluate(() => {
        const rows = [...document.querySelectorAll(".home-ledger li > a")];
        const rect = (node) => node?.getBoundingClientRect();
        return {
          widthOK: document.documentElement.scrollWidth <= innerWidth,
          rowsFit: rows.every((row) => {
            const outer = rect(row);
            const meta = rect(row.querySelector(".entry-meta"));
            const text = rect(
              row.querySelector(".belt-label") || row.querySelector("strong")
            );
            return (
              meta.right <= outer.right + 1 &&
              meta.bottom <= outer.bottom + 1 &&
              text.right <= outer.right + 1 &&
              text.top >= outer.top - 1 &&
              (innerWidth > 900 || text.bottom <= meta.top + 1)
            );
          }),
          leadersHidden: rows.every(
            (row) =>
              getComputedStyle(row.querySelector(".leader")).display === "none"
          ),
        };
      });
      assert.deepEqual(
        geometry,
        { widthOK: true, rowsFit: true, leadersHidden: width <= 900 },
        "home at " + width
      );
    }
    const shuffle = experiments.getByRole("button", {
      name: "Shuffle",
      exact: true,
    });
    const size = () =>
      experiments
        .locator("ol")
        .evaluate((list) => [
          list.offsetHeight,
          document.querySelector(".folio-footer").offsetTop,
        ]);
    await shuffle.focus();
    const before = await size();
    const initialDocument = await page.evaluate(() => performance.timeOrigin);
    let previous = await rows();
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.keyboard.press("Enter");
      await page.waitForFunction((current) => {
        const items = [...document.querySelectorAll(".home-experiments li > a")]
          .map((link) => link.getAttribute("href"))
          .sort();
        return JSON.stringify(items) !== JSON.stringify([...current].sort());
      }, previous);
      const next = await rows();
      assert.equal(next.length, 3);
      assert.notDeepEqual([...next].sort(), [...previous].sort());
      previous = next;
      assert.deepEqual(
        await size(),
        before,
        "shuffle preserves ledger and footer geometry"
      );
    }
    assert.equal(
      await page.evaluate(() => performance.timeOrigin),
      initialDocument
    );
    assert.equal(
      await page.getByRole("status").textContent(),
      "Showing 3 different writeups"
    );
    assert.equal(
      await experiments
        .locator("ol")
        .evaluate((node) => node.getAnimations({ subtree: true }).length),
      0
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.keyboard.press("Enter");
    await page.waitForFunction((current) => {
      const links = [...document.querySelectorAll(".home-experiments li > a")]
        .map((link) => link.getAttribute("href"))
        .sort();
      return JSON.stringify(links) !== JSON.stringify([...current].sort());
    }, previous);
    assert.equal(
      await experiments
        .locator("li")
        .first()
        .evaluate((row) => getComputedStyle(row).animationName),
      "home-writeup-in"
    );
    assert.deepEqual(await size(), before);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addScriptTag({ content: axe.source });
    const violations = await page.evaluate(async () =>
      (await window.axe.run()).violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map(({ target }) => target),
      }))
    );
    assert.deepEqual(violations, [], "home axe scan");
    await shuffle.blur();
    const tells = await page.locator("main:visible").evaluate((main) => {
      const banned = [...main.querySelectorAll(".card, .panel, .micro-label")];
      const surfaces = [
        ...main.querySelectorAll(
          ".home-ledger, .home-ledger :is(section, article, button)"
        ),
      ];
      const boxed = surfaces.filter((node) => {
        const style = getComputedStyle(node);
        const widths = [
          style.borderTopWidth,
          style.borderRightWidth,
          style.borderBottomWidth,
          style.borderLeftWidth,
        ];
        return (
          widths.includes("1px") ||
          widths.every((width) => parseFloat(width) > 0) ||
          (style.backgroundColor !== "rgba(0, 0, 0, 0)" &&
            style.maskImage === "none")
        );
      });
      return [...banned, ...boxed].map((node) => node.className);
    });
    assert.deepEqual(tells, [], "home tells scan");
    assert.deepEqual(errors, [], "home console stays clean");
    console.log(
      "PASS home ledgers at five widths, 140% text, stable daily SSR, three keyboard shuffles, flag safety, axe and layout"
    );
  } finally {
    await page.close();
  }
}

export async function auditHome(origin, directory, cli) {
  const executable = process.env.PHASE12_EXECUTABLE;
  assert.ok(
    executable,
    "Set PHASE12_EXECUTABLE to the Chromium binary for Lighthouse"
  );
  const categories = ["performance", "accessibility", "best-practices", "seo"];
  for (const mode of ["mobile", "desktop"]) {
    const filename = path.join(directory, "lighthouse-" + mode + ".json");
    const profile = path.join(directory, "chrome-" + mode);
    const chrome = spawn(
      executable,
      [
        "--headless",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--remote-debugging-port=0",
        "--user-data-dir=" + profile,
        "about:blank",
      ],
      { stdio: "ignore" }
    );
    let launchError;
    chrome.once("error", (error) => {
      launchError = error;
    });
    try {
      let port;
      for (let attempt = 0; attempt < 100; attempt++) {
        if (launchError) throw launchError;
        assert.equal(chrome.exitCode, null, "Chromium starts for Lighthouse");
        const address = await readFile(
          path.join(profile, "DevToolsActivePort"),
          "utf8"
        ).catch((error) => {
          if (error.code !== "ENOENT") throw error;
          return "";
        });
        port = address.split(/\r?\n/, 1)[0];
        if (port) break;
        await delay(100);
      }
      assert.ok(port, "Chromium exposes its local debugging port");
      await promisify(execFile)(
        process.execPath,
        [
          cli,
          origin,
          "--port=" + port,
          "--hostname=127.0.0.1",
          "--output=json",
          "--output-path=" + filename,
          "--quiet",
          ...(mode === "desktop" ? ["--preset=desktop"] : []),
        ],
        { timeout: 120_000 }
      );
    } finally {
      if (
        chrome.pid &&
        chrome.exitCode === null &&
        chrome.signalCode === null
      ) {
        const exited = once(chrome, "exit");
        chrome.kill();
        await exited;
      }
    }
    const { categories: results, audits } = JSON.parse(
      await readFile(filename, "utf8")
    );
    const scores = Object.fromEntries(
      categories.map((key) => [key, Math.round(results[key].score * 100)])
    );
    console.log("Lighthouse " + mode + " " + JSON.stringify(scores));
    if (Object.values(scores).some((score) => score < 95)) {
      console.log(
        Object.values(audits)
          .filter(({ score }) => score !== null && score < 0.9)
          .map(({ id, score, displayValue }) => [id, score, displayValue])
      );
    }
    assert.ok(
      Object.values(scores).every((score) => score >= 95),
      mode + " Lighthouse scores"
    );
  }
}
