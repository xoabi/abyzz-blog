import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const stage = process.env.PHASE12_STAGE || "stage-a-fixes";
const settings = stage === "stage-c";
const reference = settings ? "panel-and-player.html" : "home.html";
const output = resolve("docs/reference/diffs", stage);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 980 },
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  // Serve the mock's EB Garamond locally so network timing cannot select a fallback.
  const font = await readFile("app/fonts/garamond.woff2");
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({
      contentType: "text/css",
      body:
        "@font-face{font-family:'EB Garamond';font-weight:400 800;src:url(data:font/woff2;base64," +
        font.toString("base64") +
        ")}",
    })
  );
  const captures = [];
  let tagArea;
  for (const [name, url] of [
    ["mock", pathToFileURL(resolve("docs/design-reference", reference)).href],
    ["built", origin],
  ]) {
    await page.goto(url);
    if (settings && name === "built") {
      await page
        .getByRole("button", { name: "Reading settings", exact: true })
        .click();
      await page.locator(".settings-panel[open]").waitFor();
    }
    await page.evaluate(() => document.fonts.ready);
    if (name === "mock") {
      const paper = await (
        settings
          ? page.locator('aside[aria-label="Reading settings"]')
          : page.locator(".mt").locator("..")
      ).boundingBox();
      const x = Math.floor(paper.x);
      const y = Math.floor(paper.y - (settings ? 0 : 64));
      tagArea = {
        x,
        y,
        w: Math.ceil(paper.x + paper.width) - x,
        h: Math.ceil(paper.y + paper.height) - y,
      };
    }
    captures.push(
      (
        await page.screenshot({
          path: resolve(output, name + ".png"),
          animations: "disabled",
        })
      ).toString("base64")
    );
  }
  const result = await page.evaluate(
    async ({ captures, tag }) => {
      const canvas = document.createElement("canvas");
      canvas.width = 2560;
      canvas.height = 980;
      const ctx = canvas.getContext("2d");
      for (const [i, src] of captures.entries()) {
        const image = new Image();
        image.src = "data:image/png;base64," + src;
        await image.decode();
        ctx.drawImage(image, i * 1280, 0);
      }
      const pixels = ctx.getImageData(0, 0, 1280, 980);
      const built = ctx.getImageData(1280, 0, 1280, 980).data;
      const pair = canvas.toDataURL();
      const tagPair = document.createElement("canvas");
      tagPair.width = tag.w * 2;
      tagPair.height = tag.h;
      const tagContext = tagPair.getContext("2d");
      for (const side of [0, 1]) {
        tagContext.drawImage(
          canvas,
          tag.x + 1280 * side,
          tag.y,
          tag.w,
          tag.h,
          side * tag.w,
          0,
          tag.w,
          tag.h
        );
      }
      let different = 0;
      let differentTag = 0;
      let differentRuler = 0;
      for (let i = 0; i < built.length; i += 4) {
        const mismatch = [0, 1, 2].some(
          (c) => pixels.data[i + c] !== built[i + c]
        );
        if (mismatch) {
          different++;
          const x = (i / 4) % 1280;
          const y = Math.floor(i / 4 / 1280);
          if (x >= 1232 && y >= 96 && y < 884) differentRuler++;
          if (
            x >= tag.x &&
            x < tag.x + tag.w &&
            y >= tag.y &&
            y < tag.y + tag.h
          )
            differentTag++;
        }
        pixels.data.set(mismatch ? [255, 100, 0, 255] : [0, 0, 0, 255], i);
      }
      canvas.width = 1280;
      ctx.putImageData(pixels, 0, 0);
      return {
        pair,
        diff: canvas.toDataURL(),
        different,
        tagPair: tagPair.toDataURL(),
        differentTag,
        differentRuler,
      };
    },
    { captures, tag: tagArea }
  );
  for (const name of ["pair", "diff", "tagPair"])
    await writeFile(
      resolve(
        output,
        (settings && name === "tagPair" ? "panelPair" : name) + ".png"
      ),
      Buffer.from(result[name].split(",")[1], "base64")
    );
  console.log(
    result.different +
      " / 1254400 pixels differ (" +
      ((100 * result.different) / 1254400).toFixed(3) +
      "%, exact RGB)"
  );
  const tagPixels = tagArea.w * tagArea.h;
  console.log(
    `${settings ? "Settings panel" : "Evidence tag"}: ${result.differentTag} / ${tagPixels} (${((100 * result.differentTag) / tagPixels).toFixed(3)}%, exact RGB)`
  );
  if (stage === "stage-d") {
    const rulerPixels = 48 * (884 - 96);
    console.log(
      `Ruler strip: ${result.differentRuler} / ${rulerPixels} (${((100 * result.differentRuler) / rulerPixels).toFixed(3)}%, exact RGB)`
    );
  }
  if (!settings)
    for (const width of [320, 390, 768, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 980 });
      await page.waitForFunction((width) => innerWidth === width, width);
      await page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
      const geometry = await page.evaluate(() => {
        const title = document.querySelector(".folio-hero h1");
        const lead = document.querySelector(".folio-lead");
        const context = document.createElement("canvas").getContext("2d");
        function measure(element, firstLine) {
          const style = getComputedStyle(element);
          context.font = [
            style.fontWeight,
            style.fontSize,
            style.fontFamily,
          ].join(" ");
          const metrics = context.measureText(firstLine);
          // Use a zero-height inline box to read the browser's baseline.
          const marker = document.createElement("span");
          marker.style.display = "inline-block";
          if (element === lead) element.prepend(marker);
          else element.append(marker);
          const baseline = marker.getBoundingClientRect().top;
          marker.remove();
          return {
            top: baseline - metrics.actualBoundingBoxAscent,
            bottom: baseline + metrics.actualBoundingBoxDescent,
          };
        }
        return {
          clearance:
            measure(lead, "Notes on cybersecurity").top -
            measure(title, "abyzz").bottom,
          wordmark: parseFloat(getComputedStyle(title).fontSize),
          leadWeight: getComputedStyle(lead).fontWeight,
          center: getComputedStyle(document.querySelector(".wallpaper-center"))
            .opacity,
          edge: getComputedStyle(document.querySelector(".wallpaper-edge"))
            .opacity,
        };
      });
      console.log(width, geometry);
      assert.ok(
        geometry.clearance >= 0,
        "wordmark ink overlaps the lead at " + width
      );
      if (width === 1920) assert.equal(geometry.wordmark, 300);
      assert.equal(geometry.leadWeight, "500");
      assert.equal(geometry.center, "0.05");
      assert.equal(geometry.edge, "0.13");
      await page.screenshot({
        path: resolve(output, "home-" + width + ".png"),
        animations: "disabled",
      });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        ),
        "overflow at " + width
      );
      assert.equal(
        await page
          .locator("html")
          .evaluate((el) => getComputedStyle(el).colorScheme),
        "dark"
      );
    }
} finally {
  await browser.close();
}
