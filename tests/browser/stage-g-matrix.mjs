import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const published = Boolean(process.env.PHASE12_PUBLISHED_FIXTURE);
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const routes = [
  "/",
  "/archive",
  "/operations",
  "/projects",
  "/about",
  "/about#d-mail",
  "/license",
  ...(published
    ? [
        "/archive/example-note",
        "/operations/example-operation",
        ...["windows", "dfir", "artifacts", "forensics", "testing"].map(
          (tag) => "/tags/" + tag
        ),
      ]
    : []),
  "/missing-stage-g",
];
const widths = [1919, 1440, 1280, 768, 390, 320];
let checks = 0;
try {
  for (const width of widths) {
    for (const wide of [false, true]) {
      const page = await browser.newPage({
        reducedMotion: "reduce",
        viewport: { width, height: 980 },
      });
      await page.addInitScript((wide) => {
        if (wide)
          localStorage.setItem(
            "abyzz:reading",
            JSON.stringify({
              size: 140,
              leading: 1.9,
              tracking: 0.06,
              paragraphGap: 2,
              width: "Wide",
              bold: true,
            })
          );
      }, wide);
      for (const route of routes) {
        const response = await page.goto(new URL(route, origin).href);
        assert.equal(
          response?.status() ?? 200,
          route === routes.at(-1) ? 404 : 200,
          route
        );
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(
          (wide) =>
            document.documentElement.style.getPropertyValue("--text-scale") ===
            (wide ? "1.4" : "1"),
          wide
        );
        const problems = await page.evaluate((fragment) => {
          const issues = [];
          const root = document.documentElement;
          const mast = document
            .querySelector(".folio-head")
            .getBoundingClientRect();
          const visible = (node) =>
            node &&
            node.getClientRects().length &&
            getComputedStyle(node).visibility !== "hidden";
          const heading = [
            ...document.querySelectorAll(fragment ? "#d-mail h2" : "main h1"),
          ].find(visible);
          if (root.scrollWidth > innerWidth)
            issues.push("horizontal page overflow");
          if (!heading || heading.getBoundingClientRect().top < mast.bottom - 1)
            issues.push("heading behind masthead");
          for (const item of document.querySelectorAll(
            "main :is(h1,h2,p,dt,dd,.entry-meta,.editorial-key)"
          )) {
            if (!visible(item) || item.closest("pre")) continue;
            const range = document.createRange();
            range.selectNodeContents(item);
            if (
              [...range.getClientRects()].some(
                (box) => box.left < -1 || box.right > innerWidth + 1
              )
            )
              issues.push(
                "text outside viewport: " + item.textContent.trim().slice(0, 60)
              );
          }
          const controls = [".lab-badge", ".lab-player-toggle", "#scroll-ruler"]
            .map((selector) => document.querySelector(selector))
            .filter(visible);
          for (const [index, a] of controls.entries()) {
            const box = a.getBoundingClientRect();
            for (const b of controls.slice(index + 1)) {
              const other = b.getBoundingClientRect();
              if (
                box.left < other.right &&
                box.right > other.left &&
                box.top < other.bottom &&
                box.bottom > other.top
              )
                issues.push("fixed controls overlap");
            }
          }
          return issues;
        }, route.includes("#"));
        assert.deepEqual(
          problems,
          [],
          width + "px " + (wide ? "maximum" : "default") + " " + route
        );
        checks++;
      }
      await page.close();
    }
    console.log(width + "px: default and maximum reading settings passed");
  }
  console.log(checks + " route and reading-setting checks passed");
} finally {
  await browser.close();
}
