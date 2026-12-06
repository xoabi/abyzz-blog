import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const output = resolve("docs/reference/diffs/stage-f/routes");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const routes = [
  ["home", "/"],
  ["lab-notes", "/archive"],
  ["lab-note", "/archive/example-note"],
  ["experiments", "/operations"],
  ["experiment", "/operations/example-operation"],
  ["gadgets", "/projects"],
  ["about", "/about"],
  ["d-mail", "/about#d-mail"],
  ["profile", "/license"],
  ...["windows", "dfir", "artifacts", "forensics", "testing"].map((tag) => [
    "field-" + tag,
    "/tags/" + tag,
  ]),
  ["404", "/missing-stage-f"],
];

async function check(page, label, fragment) {
  await page
    .locator(fragment ? "#d-mail h2:visible" : "main h1:visible")
    .waitFor();
  await page.evaluate(() => document.fonts.ready);
  const issues = await page.evaluate((fragment) => {
    const problems = [];
    const heading = Array.from(
      document.querySelectorAll(fragment ? "#d-mail h2" : "main h1")
    ).find((element) => element.getClientRects().length > 0);
    const main = heading.closest("main");
    const masthead = document.querySelector(".folio-head");
    if (document.documentElement.scrollWidth !== innerWidth)
      problems.push("document width");
    // Home's wide decorative gear is deliberately clipped by the folio.
    if (
      !main.querySelector(".outline-gear") &&
      main.scrollWidth > main.clientWidth + 1
    )
      problems.push("main overflows horizontally");
    if (
      heading.getBoundingClientRect().top <
      masthead.getBoundingClientRect().bottom - 1
    )
      problems.push(
        "heading is hidden behind the masthead (y=" +
          heading.getBoundingClientRect().top +
          ", scroll=" +
          scrollY +
          ")"
      );
    for (const node of main.querySelectorAll(
      "h1, h2, p, dt, dd, .entry-index strong, .entry-meta"
    )) {
      if (!node.getClientRects().length || node.closest("pre")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      if (
        [...range.getClientRects()].some(
          (rect) => rect.left < -1 || rect.right > innerWidth + 1
        )
      )
        problems.push("text overflow: " + node.textContent.trim().slice(0, 48));
    }
    return problems;
  }, fragment);
  assert.deepEqual(issues, [], label);
}

async function overlays(page, label) {
  const ruler = page.locator("#scroll-ruler");
  const badge = page.locator(".lab-badge");
  const panel = page.locator(".settings-panel");
  const player = page.locator(".lab-player");
  const openSettings = page.getByRole("button", {
    name: "Reading settings",
    exact: true,
  });
  const openPlayer = page.getByRole("button", { name: "Open music player" });
  async function noOverlap(selectors) {
    await page.waitForFunction(
      (selectors) => {
        const visible = selectors.flatMap((query) => {
          const element = document.querySelector(query);
          if (!element || getComputedStyle(element).visibility === "hidden")
            return [];
          return [element.getBoundingClientRect()];
        });
        const overlaps = (a, b) =>
          a.left < b.right &&
          a.right > b.left &&
          a.top < b.bottom &&
          a.bottom > b.top;
        return visible.every((a, index) =>
          visible.slice(index + 1).every((b) => !overlaps(a, b))
        );
      },
      selectors,
      { timeout: 4000 }
    );
  }
  assert.deepEqual(
    await badge.evaluate((el) => [el.clientWidth, el.clientHeight]),
    [44, 44],
    label
  );
  const hasPlayer = Boolean(await player.count());
  if (hasPlayer) {
    await openPlayer.click();
    await page.locator(".lab-player-panel").waitFor();
    await noOverlap([".lab-player", ".folio-footer", ".lab-badge"]);
    if ((await ruler.getAttribute("data-scrollable")) === "true")
      await noOverlap([".lab-player", "#scroll-ruler", ".lab-badge"]);
  }
  await openSettings.click();
  await panel.waitFor();
  try {
    await noOverlap([
      ".lab-badge",
      ".settings-panel",
      "#scroll-ruler",
      ...(hasPlayer ? [".lab-player"] : []),
    ]);
  } catch (error) {
    throw new Error(label + " settings overlay collision", { cause: error });
  }
  assert.equal(
    await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    true,
    label + " settings overflow"
  );
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
}

try {
  for (const width of [1919, 1440, 1280, 768, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 980 },
      reducedMotion: "reduce",
    });
    for (const [label, path] of routes) {
      const response = await page.goto(new URL(path, origin).href);
      if (response)
        assert.equal(response.status(), label === "404" ? 404 : 200, label);
      else
        assert.equal(
          label,
          "d-mail",
          "only a same-document fragment skips HTTP"
        );
      await page.evaluate(() => document.fonts.ready);
      await check(page, width + " " + label, label === "d-mail");
      if (width === 1919 || width === 390)
        await page.screenshot({
          path: resolve(output, label + "-" + width + ".png"),
          fullPage: true,
          animations: "disabled",
        });
      await overlays(page, width + " " + label);
    }
    console.log(
      width +
        "px: all " +
        routes.length +
        " routes/fragments pass geometry and overlay checks"
    );
    await page.close();
  }

  const small = await browser.newPage({
    viewport: { width: 320, height: 870 },
    reducedMotion: "reduce",
  });
  await small.goto(origin);
  const prefs = small.getByRole("dialog", { name: "Reading settings" });
  await small
    .getByRole("button", { name: "Reading settings", exact: true })
    .click();
  const enlarge = prefs.getByRole("button", { name: "Increase text size" });
  for (let i = 0; i < 8; i++) await enlarge.click();
  const leading = prefs.getByRole("slider", { name: "Line spacing" });
  await leading.press("End");
  await prefs.getByRole("slider", { name: "Letter spacing" }).press("End");
  await prefs.getByRole("slider", { name: "Paragraph spacing" }).press("End");
  await prefs.getByRole("button", { name: "Wide" }).click();
  await small.keyboard.press("Escape");
  await prefs.waitFor({ state: "detached" });

  for (const [label, path] of routes) {
    await small.goto(new URL(path, origin).href);
    await small.waitForFunction(
      () =>
        document.documentElement.style.getPropertyValue("--text-scale") ===
        "1.4"
    );
    await small.evaluate(() => document.fonts.ready);
    const values = await small.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const style = document.querySelector(
        ".editorial-lead, .folio-lead, [data-entry-prose], .entry-index > p"
      );
      return {
        scale: root.getPropertyValue("--text-scale").trim(),
        leading: root.getPropertyValue("--leading").trim(),
        tracking: root.getPropertyValue("--tracking").trim(),
        measure: root.getPropertyValue("--measure").trim(),
        gap: root.getPropertyValue("--paragraph-gap").trim(),
        font: style ? parseFloat(getComputedStyle(style).fontSize) : null,
      };
    });
    assert.deepEqual(
      [
        values.scale,
        values.leading,
        values.tracking,
        values.measure,
        values.gap,
      ],
      ["1.4", "1.9", "0.06em", "80ch", "2em"],
      label + " persisted reading settings"
    );
    if (values.font !== null)
      assert.ok(values.font >= 29, label + " scales prose");
    await check(small, "320px at 140% " + label, label === "d-mail");
    await overlays(small, "320px at 140% " + label);
  }
  console.log(
    "320px at 140%: all routes clear, saved size, width and sliders restored"
  );
  await small.close();

  const utility = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
    reducedMotion: "reduce",
  });
  await utility.goto(new URL("/about#d-mail", origin).href);
  const send = utility.getByRole("link", { name: "Send D-Mail" });
  assert.ok((await send.getAttribute("href")).startsWith("mailto:"));
  const copyEmail = utility.getByRole("button", { name: "Copy email" });
  if (await copyEmail.count()) {
    await copyEmail.click();
    await utility.getByText("Email address copied.", { exact: true }).waitFor();
    assert.equal(
      await utility.evaluate(() => navigator.clipboard.readText()),
      (await send.getAttribute("href")).slice(7)
    );
  }
  await utility.goto(new URL("/operations/example-operation", origin).href);
  await utility.getByRole("button", { name: "Copy code" }).click();
  await utility.getByRole("button", { name: "Copied" }).waitFor();
  assert.match(
    await utility.evaluate(() => navigator.clipboard.readText()),
    /file evidence\.zip/
  );
  assert.match(
    await utility.getByRole("region", { name: "Provenance" }).innerText(),
    /[0-9a-f]{64}/
  );
  console.log(
    "D-Mail and code clipboard, mailto target and SHA-256 provenance passed"
  );
  for (const [label, path] of routes) {
    await utility.goto(new URL(path, origin).href);
    await utility.locator("main h1:visible").waitFor();
    const tells = await utility.locator("main:visible").evaluate((main) => {
      const issues = [];
      for (const node of main.querySelectorAll(
        ".card, .panel, .micro-label, .archive-title, .italic"
      ))
        issues.push("legacy treatment: " + node.className);
      const accent = getComputedStyle(document.documentElement)
        .getPropertyValue("--nixie")
        .trim();
      const canvas = document.createElement("canvas").getContext("2d");
      canvas.fillStyle = accent;
      const accentRgb = canvas.fillStyle;
      for (const node of main.querySelectorAll(
        "section, article, aside, button, blockquote, hr, em"
      )) {
        if (!node.getClientRects().length) continue;
        const style = getComputedStyle(node);
        const widths = [
          style.borderTopWidth,
          style.borderRightWidth,
          style.borderBottomWidth,
          style.borderLeftWidth,
        ];
        if (
          widths.includes("1px") ||
          widths.every((width) => parseFloat(width) > 0)
        )
          issues.push("bordered or hairline surface: " + node.className);
        if (
          style.backgroundColor !== "rgba(0, 0, 0, 0)" &&
          style.maskImage === "none"
        )
          issues.push("filled surface without cut-outs: " + node.className);
        canvas.fillStyle = style.color;
        if (style.fontStyle === "italic" && canvas.fillStyle === accentRgb)
          issues.push("italic accent: " + node.className);
      }
      return issues;
    });
    assert.deepEqual(tells, [], label + " tells scan");
  }
  console.log("Tells scan passed on all content routes");
  await utility.close();
  const gallery = routes
    .map(
      ([name, route]) => `
    <section><h2>${route}</h2>
      ${[1919, 390].map((width) => `<figure><a href="${name}-${width}.png"><img src="${name}-${width}.png" alt="" loading="lazy"></a><figcaption>${width} px</figcaption></figure>`).join("")}
    </section>`
    )
    .join("");
  await writeFile(
    resolve(output, "index.html"),
    `<!doctype html>
    <html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Stage F route screenshots</title><style>
      body{font:16px system-ui;margin:24px;background:#0c0a09;color:#f3efe8}
      section{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,1fr);gap:12px;max-width:1300px;margin-block:24px}
      h2{grid-column:1/-1;margin:0}figure{min-width:0;margin:0}img{width:100%;height:280px;object-fit:contain;object-position:left top}
    </style><h1>Stage F route screenshots</h1>${gallery}</html>`
  );
} finally {
  await browser.close();
}
