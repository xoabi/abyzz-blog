import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { browserArtifacts } from "./artifacts.mjs";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const reference = await readFile("docs/reference/badge.svg", "utf8");

const output = browserArtifacts("badge");
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});

try {
  for (const dpr of [1, 2]) {
    const page = await browser.newPage({ deviceScaleFactor: dpr });
    await page.addInitScript(() =>
      sessionStorage.setItem("abyzz:boot-seen", "1")
    );
    await page.goto(origin);
    const badge = page.getByRole("button", {
      name: "Reading settings",
      exact: true,
    });
    assert.deepEqual(
      await badge.evaluate((el) => {
        const css = getComputedStyle(el);
        return [
          el.offsetWidth,
          el.offsetHeight,
          css.backgroundColor,
          css.borderWidth,
          css.boxShadow,
          css.maskImage,
          css.outlineStyle,
        ];
      }),
      [44, 44, "rgba(0, 0, 0, 0)", "0px", "none", "none", "none"]
    );
    const result = await badge.evaluate(
      async (button, { reference, dpr }) => {
        const original = new DOMParser().parseFromString(
          reference,
          "image/svg+xml"
        ).documentElement;
        original.querySelector("metadata").remove();
        original.setAttribute("width", "44");
        original.setAttribute("height", "44");
        const built = button.querySelector("svg");
        const paths = (svg) =>
          Array.from(svg.querySelectorAll("path"), (path) =>
            path.getAttribute("d")
          );
        const matchingGeometry =
          JSON.stringify(paths(built)) === JSON.stringify(paths(original));
        const workingGear = built.querySelector(".badge-gear");
        const spin = workingGear
          .getAnimations()
          .find((item) => item.animationName === "badge-idle");
        spin.pause();
        await spin.ready;
        const gallery = document.createElement("section");
        gallery.id = "badge-gallery";
        gallery.style.cssText =
          "position:fixed;inset:0 auto auto 0;z-index:1000;background:#38312a;color:white;padding:14px;display:grid;grid-template-columns:repeat(3,auto);gap:12px;font:14px sans-serif";

        async function sample(svg) {
          const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
            type: "image/svg+xml",
          });
          const url = URL.createObjectURL(blob);
          try {
            const image = new Image();
            image.src = url;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 44 * dpr;
            canvas.style.width = canvas.style.height = "44px";
            const ctx = canvas.getContext("2d");
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
            return {
              canvas,
              pixels: ctx.getImageData(0, 0, canvas.width, canvas.height).data,
            };
          } finally {
            URL.revokeObjectURL(url);
          }
        }

        const matches = [];
        const pivots = [];
        const inkMatrices = [];
        let prior;
        for (const angle of [0, 22.5, 74]) {
          spin.currentTime = (24000 * angle) / 360;
          const { e, f } = workingGear.getCTM();
          pivots.push([e, f]);
          const {
            a,
            b,
            c,
            d,
            e: x,
            f: y,
          } = built.querySelector(".badge-ink").getCTM();
          inkMatrices.push([a, b, c, d, x, y]);
          const clone = built.cloneNode(true);
          const rotating = clone.querySelector(".badge-gear");
          rotating.style.rotate = getComputedStyle(workingGear).rotate;
          clone.style.setProperty(
            "--ink",
            getComputedStyle(document.documentElement).getPropertyValue("--ink")
          );
          clone.style.setProperty(
            "--accent",
            getComputedStyle(document.documentElement).getPropertyValue(
              "--accent"
            )
          );
          original
            .querySelector(".badge-gear")
            .setAttribute("transform", "rotate(" + angle + ")");
          const actual = await sample(clone);
          const expected = await sample(original);
          const cell = document.createElement("div");
          cell.style.cssText = "display:grid;justify-items:center;gap:6px";
          cell.append(expected.canvas, actual.canvas, angle + "°");
          gallery.append(cell);
          const difference = actual.pixels.reduce(
            (count, value, index) =>
              count + (Math.abs(value - expected.pixels[index]) > 1 ? 1 : 0),
            0
          );
          matches.push({
            difference,
            turned:
              !prior ||
              actual.pixels.some((value, index) => value !== prior[index]),
          });
          prior = actual.pixels;
        }
        document.body.append(gallery);
        return {
          matchingGeometry,
          matches,
          pivots,
          inkMatrices,
          masks: built.querySelectorAll("mask").length,
        };
      },
      { reference, dpr }
    );
    await page
      .locator("#badge-gallery")
      .screenshot({ path: resolve(output, "badge-" + dpr + "x.png") });
    assert.ok(result.matchingGeometry);
    assert.equal(result.masks, 0);
    assert.ok(
      result.inkMatrices.every((matrix) =>
        matrix.every((part, i) => part === result.inkMatrices[0][i])
      )
    );
    assert.ok(
      result.pivots.every((pivot) =>
        pivot.every((part, i) => Math.abs(part - result.pivots[0][i]) < 0.001)
      )
    );
    assert.ok(
      result.matches.every(
        ({ difference, turned }) => difference === 0 && turned
      ),
      JSON.stringify(result.matches)
    );
    console.log(
      dpr + "×: reference and live artwork match at 0°, 22.5°, and 74°"
    );
    await page.close();
  }
} finally {
  await browser.close();
}
