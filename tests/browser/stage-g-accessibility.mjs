import assert from "node:assert/strict";
import axe from "axe-core";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const published = Boolean(process.env.PHASE12_PUBLISHED_FIXTURE);
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const routes = [
  "/",
  "/notes",
  "/experiments",
  "/projects",
  "/about",
  "/about#d-mail",
  "/profile",
  ...(published
    ? [
        "/notes/example-note",
        "/experiments/example-operation",
        ...["windows", "dfir", "artifacts", "forensics", "testing"].map(
          (tag) => "/tags/" + tag
        ),
      ]
    : []),
  "/missing-accessibility",
];
const problems = [];
let scans = 0;

async function scan(page, label) {
  await page.evaluate(() => document.fonts.ready);
  const ids = await page
    .locator("[id]")
    .evaluateAll((nodes) => nodes.map((node) => node.id));
  assert.equal(new Set(ids).size, ids.length, label + " duplicate IDs");
  const violations = await page.evaluate(
    async () => (await window.axe.run()).violations
  );
  scans++;
  for (const { id, nodes } of violations) {
    problems.push({
      label,
      id,
      nodes: nodes.map(({ target, failureSummary }) => [
        target,
        failureSummary,
      ]),
    });
  }
}

try {
  for (const field of ["Alpha", "Beta"]) {
    const page = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 800 },
    });
    await page.addInitScript(
      (field) =>
        localStorage.setItem("abyzz:reading", JSON.stringify({ field })),
      field
    );
    for (const route of routes) {
      await page.goto(new URL(route, origin).href);
      await page.waitForFunction(
        (field) => document.documentElement.dataset.field === field,
        field
      );
      await page.addScriptTag({ content: axe.source });
      await scan(page, field + " " + route + " default");
      const setting = page.getByRole("button", {
        name: "Reading settings",
        exact: true,
      });
      await setting.click();
      const dialog = page.getByRole("dialog", { name: "Reading settings" });
      await dialog.getByRole("slider", { name: "Line spacing" }).waitFor();
      await scan(page, field + " " + route + " settings");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      assert.equal(
        await setting.evaluate((key) => document.activeElement === key),
        true
      );
      const key = page.getByRole("button", { name: "Open music player" });
      await key.click();
      const tracks = page.getByRole("button", { name: /^Tracks/ });
      if ((await tracks.getAttribute("aria-expanded")) === "false")
        await tracks.click();
      const current = page
        .getByRole("list", { name: /track list/i })
        .locator('[aria-current="true"]');
      await current.waitFor({ state: "attached" });
      assert.equal(await current.count(), 1);
      await scan(page, field + " " + route + " player");
      await page.keyboard.press("Escape");
      await key.waitFor();
      assert.equal(
        await key.evaluate((element) => document.activeElement === element),
        true
      );
    }
    await page.close();
  }

  const keyboard = await browser.newPage({
    viewport: { width: 1280, height: 620 },
    reducedMotion: "reduce",
  });
  await keyboard.goto(new URL("/about", origin).href);
  await keyboard.waitForFunction(() => document.documentElement.dataset.field);
  await keyboard.keyboard.press("Tab");
  const skip = keyboard.getByRole("link", { name: "Skip to main content" });
  assert.equal(
    await skip.evaluate(
      (link) =>
        link === document.activeElement && link.matches(":focus-visible")
    ),
    true
  );
  await keyboard.keyboard.press("Enter");
  assert.equal(
    await keyboard.evaluate(() => document.activeElement.id),
    "main-content"
  );
  const ruler = keyboard.getByRole("scrollbar", {
    name: "Page scroll position",
  });
  await ruler.press("End");
  await keyboard.waitForFunction(
    () =>
      document.querySelector("#scroll-ruler").getAttribute("aria-valuenow") ===
      "100"
  );
  await ruler.press("Home");
  await keyboard.waitForFunction(() => scrollY === 0);
  await keyboard
    .getByRole("button", { name: "Reading settings", exact: true })
    .press("Enter");
  const leading = keyboard.getByRole("slider", { name: "Line spacing" });
  const old = Number(await leading.inputValue());
  await leading.press("ArrowRight");
  assert.ok(Number(await leading.inputValue()) > old);
  await keyboard.keyboard.press("Escape");
  await keyboard
    .getByRole("button", { name: "Open music player" })
    .press("Enter");
  const volume = keyboard.getByRole("slider", { name: "Volume", exact: true });
  const priorVolume = Number(await volume.inputValue());
  await volume.press("ArrowLeft");
  assert.ok(Number(await volume.inputValue()) < priorVolume);
  await keyboard.close();

  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  await touch.goto(origin);
  await touch
    .getByRole("button", { name: "Reading settings", exact: true })
    .tap();
  const shortTargets = await touch.evaluate(() =>
    [
      ...document.querySelectorAll(
        ".folio-nav a, .folio-menu-toggle, .lab-badge, .settings-panel button, .settings-panel input"
      ),
    ]
      .filter(
        (item) =>
          item.getClientRects().length > 0 &&
          (item.getBoundingClientRect().height < 44 ||
            item.getBoundingClientRect().width < 44)
      )
      .map((item) => item.getAttribute("aria-label") || item.textContent)
  );
  assert.deepEqual(shortTargets, []);
  await touch.close();
  assert.deepEqual(problems, []);
  console.log(scans + " axe scans passed; keyboard and touch checks passed");
} finally {
  await browser.close();
}
