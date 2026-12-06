import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const output = resolve("docs/reference/diffs/stage-f");
const width = 1280;
const height = 980;
await mkdir(output, { recursive: true });
const font = (await readFile("app/fonts/garamond.woff2")).toString("base64");
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width, height },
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
  const images = [];
  for (const [label, url] of [
    [
      "mock",
      pathToFileURL(resolve("docs/design-reference/entry-page.html")).href,
    ],
    ["built", new URL("/archive/example-note", origin).href],
  ]) {
    await page.goto(url);
    if (label === "built") {
      await page.locator("[data-entry-prose]:visible").waitFor();
      await page.locator(".lab-badge").waitFor();
      if (process.env.PHASE12_REQUIRE_PLAYER)
        await page.getByRole("button", { name: "Open music player" }).waitFor();
    }
    await page.evaluate(async () => {
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done))
      );
      await document.fonts.ready;
    });
    images.push(
      (
        await page.screenshot({
          path: resolve(output, "entry-" + label + ".png"),
          animations: "disabled",
        })
      ).toString("base64")
    );
  }
  const result = await page.evaluate(
    async ({ images, width, height }) => {
      const canvas = document.createElement("canvas");
      canvas.width = width * 2;
      canvas.height = height;
      const context = canvas.getContext("2d");
      for (const [side, data] of images.entries()) {
        const bitmap = new Image();
        bitmap.src = "data:image/png;base64," + data;
        await bitmap.decode();
        context.drawImage(bitmap, side * width, 0);
      }
      const pair = canvas.toDataURL();
      const first = context.getImageData(0, 0, width, height);
      const second = context.getImageData(width, 0, width, height);
      let count = 0;
      for (let i = 0; i < first.data.length; i += 4) {
        const differs = [0, 1, 2].some(
          (offset) => first.data[i + offset] !== second.data[i + offset]
        );
        if (differs) count++;
        first.data.set(differs ? [255, 154, 46, 255] : [0, 0, 0, 255], i);
      }
      canvas.width = width;
      context.putImageData(first, 0, 0);
      return { count, pair, differences: canvas.toDataURL() };
    },
    { images, width, height }
  );
  for (const [title, png] of [
    ["pair", result.pair],
    ["diff", result.differences],
  ])
    await writeFile(
      resolve(output, "entry-" + title + ".png"),
      Buffer.from(png.split(",")[1], "base64")
    );
  console.log(
    `Entry exact RGB diff: ${result.count}/${width * height} (${((result.count * 100) / (width * height)).toFixed(3)}%)`
  );
} finally {
  await browser.close();
}
