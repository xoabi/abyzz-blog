import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const fixture = Boolean(process.env.PHASE12_PUBLISHED_FIXTURE);
const samples = ["/archive/example-note", "/operations/example-operation"];
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const paths = [
  "/",
  "/archive",
  "/operations",
  ...samples,
  "/about",
  "/projects",
  "/license",
  ...(fixture
    ? ["windows", "dfir", "artifacts", "forensics", "testing"].map(
        (tag) => "/tags/" + tag
      )
    : []),
  "/about#d-mail",
  "/missing-console-check",
];
try {
  for (const path of paths) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const messages = [];
    const url = new URL(path, origin).href;
    const missing =
      path === paths.at(-1) || (!fixture && samples.includes(path));
    page.on("console", (message) => {
      // The missing document must return an HTTP 404. Chromium reports
      // that status as a network console error with the document URL.
      if (
        missing &&
        message.location().url === url &&
        message.text() ===
          "Failed to load resource: the server responded with a status of 404 (Not Found)"
      )
        return;
      if (["warning", "error"].includes(message.type()))
        messages.push(message.text());
    });
    page.on("pageerror", (error) => messages.push(error.message));
    const response = await page.goto(url);
    assert.equal(response.status(), missing ? 404 : 200, path);
    const badge = page.getByRole("button", {
      name: "Reading settings",
      exact: true,
    });
    await badge.click();
    await page.getByRole("dialog", { name: "Reading settings" }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".settings-panel").waitFor({ state: "detached" });
    assert.deepEqual(messages, [], path);
    console.log("Clean console", path);
    await page.close();
  }
} finally {
  await browser.close();
}
