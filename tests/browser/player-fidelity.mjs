import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const output = resolve("docs/reference/diffs/player-fields");
const font = (await readFile("app/fonts/garamond.woff2")).toString("base64");
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
await mkdir(output, { recursive: true });

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 980 },
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({
      contentType: "text/css",
      body:
        "@font-face{font-family:'EB Garamond';font-weight:400 800;src:url(data:font/woff2;base64," +
        font +
        ")}",
    })
  );
  await page.addInitScript((site) => {
    if (location.origin === site) {
      localStorage.removeItem("abyzz:player");
      localStorage.removeItem("abyzz:player:demo");
    }
  }, new URL(origin).origin);
  const fixtures = {};
  for (const [state, file, selector] of [
    [
      "collapsed",
      "home.html",
      page.getByRole("button", { name: "Open music player" }),
    ],
    [
      "expanded",
      "panel-and-player.html",
      page.getByRole("button", { name: "Previous" }).locator("xpath=../.."),
    ],
  ]) {
    await page.goto(pathToFileURL(resolve("docs/design-reference", file)).href);
    await page.evaluate(() => document.fonts.ready);
    const bounds = await selector.boundingBox();
    assert.ok(bounds);
    const screenshot = await selector.screenshot({
      path: resolve(output, state + "-mock.png"),
      animations: "disabled",
    });
    fixtures[state] = { bounds, data: screenshot.toString("base64") };
  }

  for (const width of [1280, 1919]) {
    await page.setViewportSize({ width, height: 980 });
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    const toggle = page.getByRole("button", { name: "Open music player" });
    await toggle.waitFor();
    for (const state of ["collapsed", "expanded"]) {
      const element =
        state === "collapsed" ? toggle : page.locator(".lab-player-panel");
      if (state === "expanded") {
        await toggle.click();
        await page.getByRole("button", { name: "Next" }).click();
        await page.getByRole("button", { name: "Play", exact: true }).click();
        await page.waitForFunction(
          () => document.querySelector(".lab-player").dataset.playing === "true"
        );
        await page.getByRole("button", { name: "Pause", exact: true }).click();
        const seek = page.getByRole("slider", { name: "Seek" });
        const track = await seek.boundingBox();
        await seek.click({
          position: { x: track.width * 0.34, y: track.height / 2 },
        });
        await page.evaluate(() => {
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur();
        });
        await page.waitForFunction(
          () =>
            parseFloat(
              document.querySelector(".lab-player-perforation i").style.width
            ) > 30
        );
      }
      await page.screenshot({
        path: resolve(output, `player-${state}-${width}.png`),
        animations: "disabled",
      });
      if (state === "expanded") {
        await page.getByRole("button", { name: "Beta", exact: true }).click();
        await page.getByRole("button", { name: /^Tracks/ }).click();
        await page.getByRole("list", { name: "Beta track list" }).waitFor();
        await page.screenshot({
          path: resolve(output, `player-beta-${width}.png`),
          animations: "disabled",
        });
        await page.getByRole("button", { name: /^Tracks/ }).click();
        await page.getByRole("button", { name: "Alpha", exact: true }).click();
        // Render the same saved position used in the Alpha screenshot.
        await page.getByRole("button", { name: "Play", exact: true }).click();
        await page.waitForFunction(
          () => document.querySelector(".lab-player").dataset.playing === "true"
        );
        await page.getByRole("button", { name: "Pause", exact: true }).click();
      }
      if (width !== 1280) continue;
      const bounds = await element.boundingBox();
      const data = (
        await element.screenshot({
          path: resolve(output, state + "-built.png"),
        })
      ).toString("base64");
      const result = await page.evaluate(
        async ({ mock, data }) => {
          async function fromPNG(contents) {
            const image = new Image();
            image.src = "data:image/png;base64," + contents;
            await image.decode();
            return image;
          }
          const [reference, actual] = await Promise.all([
            fromPNG(mock),
            fromPNG(data),
          ]);
          const width = Math.max(reference.width, actual.width);
          const height = Math.max(reference.height, actual.height);
          const canvas = document.createElement("canvas");
          canvas.width = width * 2;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = getComputedStyle(
            document.documentElement
          ).getPropertyValue("--bg");
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(reference, 0, 0);
          ctx.drawImage(actual, width, 0);
          const pair = canvas.toDataURL();
          const a = ctx.getImageData(0, 0, width, height);
          const b = ctx.getImageData(width, 0, width, height);
          let changed = 0;
          for (let i = 0; i < a.data.length; i += 4) {
            const differs = [0, 1, 2].some(
              (j) => a.data[i + j] !== b.data[i + j]
            );
            if (differs) changed++;
            a.data.set(differs ? [255, 154, 46, 255] : [0, 0, 0, 255], i);
          }
          canvas.width = width;
          ctx.putImageData(a, 0, 0);
          return {
            pair,
            diff: canvas.toDataURL(),
            changed,
            total: width * height,
          };
        },
        { mock: fixtures[state].data, data }
      );
      for (const kind of ["pair", "diff"]) {
        await writeFile(
          resolve(output, state + "-" + kind + ".png"),
          Buffer.from(result[kind].split(",")[1], "base64")
        );
      }
      console.log(
        state + " mock bounds",
        fixtures[state].bounds,
        "built",
        bounds
      );
      console.log(
        state + " exact RGB crop diff",
        result.changed + "/" + result.total,
        ((100 * result.changed) / result.total).toFixed(3) + "%"
      );
    }
  }
} finally {
  await browser.close();
}
