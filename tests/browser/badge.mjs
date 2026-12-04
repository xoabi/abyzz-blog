import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const reference = await readFile("docs/reference/badge.svg", "utf8");
const output = resolve("docs/reference/diffs/badge-and-console");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
try {
  for (const dpr of [1, 2]) {
    const page = await browser.newPage({
      deviceScaleFactor: dpr,
      reducedMotion: "reduce",
    });
    await page.goto(origin);
    const badge = page.locator(".lab-badge");
    assert.deepEqual(
      await badge.evaluate((el) => [
        el.offsetWidth,
        el.offsetHeight,
        getComputedStyle(el).backgroundColor,
      ]),
      [44, 44, "rgba(0, 0, 0, 0)"]
    );
    const samples = await badge.evaluate(
      async (button, { reference, dpr }) => {
        const source = new DOMParser().parseFromString(
          reference,
          "image/svg+xml"
        );
        const original = source.documentElement;
        original.querySelector("metadata")?.remove();
        original.setAttribute("width", "44");
        original.setAttribute("height", "44");
        for (const node of original.querySelectorAll("[fill]")) {
          const fill = node.getAttribute("fill");
          if (fill === "#B3261E") node.setAttribute("fill", "#F3EFE8");
          if (fill === "#1A1511") node.setAttribute("fill", "#FF00FF");
        }
        const gallery = document.createElement("section");
        gallery.id = "badge-gallery";
        gallery.style.cssText =
          "position:fixed;inset:0 auto auto 0;z-index:1000;background:#38312a;color:white;padding:14px;display:grid;grid-template-columns:repeat(2,auto);gap:10px;font:14px sans-serif";
        async function sample(svg, expected) {
          // Give the standalone SVG the exact computed paints of the inline SVG.
          svg.style.setProperty("--ink", "#F3EFE8");
          svg.style.setProperty("--accent", "#FF9A2E");
          const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
            type: "image/svg+xml",
          });
          const url = URL.createObjectURL(blob);
          const picture = new Image();
          try {
            picture.src = url;
            await picture.decode();
            const cn = document.createElement("canvas");
            cn.width = cn.height = dpr * 44;
            cn.style.width = cn.style.height = "44px";
            const ctx = cn.getContext("2d");
            ctx.drawImage(picture, 0, 0, cn.width, cn.height);
            const data = ctx.getImageData(0, 0, cn.width, cn.height);
            if (expected) {
              for (let index = 0; index < data.data.length; index += 4) {
                const [r, g, b] = data.data.slice(index, index + 3);
                if (r > 200 && b > g + 18) {
                  const ink = g > 0 && b - r > -15;
                  const paint = ink ? [243, 239, 232] : [255, 154, 46];
                  data.data.set(paint, index);
                  data.data[index + 3] *= Math.min(1, g / paint[1]);
                }
              }
              ctx.putImageData(data, 0, 0);
            }
            return { canvas: cn, pixels: Array.from(data.data) };
          } finally {
            URL.revokeObjectURL(url);
          }
        }
        const results = [];
        for (const degrees of [0, 90]) {
          original
            .querySelector(".badge-gear")
            .setAttribute("transform", `rotate(${degrees})`);
          const built = button.querySelector("svg").cloneNode(true);
          // SVG local coordinates match the individual CSS rotate on the live gear.
          built
            .querySelector(".badge-gear")
            .setAttribute("transform", `rotate(${degrees})`);
          const row = [];
          for (const [source, expected, label] of [
            [original, true, "Reference"],
            [built, false, "Built"],
          ]) {
            const image = await sample(source, expected);
            const cell = document.createElement("div");
            cell.style.cssText = "display:grid;justify-items:center;gap:6px";
            cell.append(image.canvas, label + " " + degrees + "°");
            gallery.append(cell);
            row.push(image.pixels);
          }
          built.querySelector(".badge-gear").remove();
          row.push((await sample(built, false)).pixels);
          results.push(row);
        }
        document.body.append(gallery);
        return results;
      },
      { reference, dpr }
    );
    const ref = samples[0][0],
      built = samples[0][1];
    let matching = 0,
      either = 0;
    for (let index = 0; index < ref.length; index += 4) {
      const a = (ref[index + 3] * ref[index + 1]) / 255 > 88,
        b = (built[index + 3] * built[index + 1]) / 255 > 88;
      if (a || b) either++;
      if (a && b) matching++;
    }
    assert.ok(
      matching / either > 0.9,
      `reference and rebuilt badge silhouettes match at rest (${matching}/${either})`
    );
    assert.deepEqual(
      samples[0][2],
      samples[1][2],
      "the isolated ink and cutouts are stationary"
    );
    assert.notDeepEqual(samples[0][1], samples[1][1], "the orange gear turns");
    await page
      .locator("#badge-gallery")
      .screenshot({ path: resolve(output, `badge-${dpr}x.png`) });
    console.log(
      dpr + "x",
      ((100 * matching) / either).toFixed(2) +
        "% rest silhouette overlap and stationary ink"
    );
    await page.close();
  }
} finally {
  await browser.close();
}
