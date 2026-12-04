import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const paths = [
  "/",
  "/archive",
  "/operations",
  "/operations/example-operation",
  "/about",
  "/projects",
  "/missing-console-check",
];
try {
  for (const path of paths) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const messages = [];
    let notFoundStatus;
    page.on("console", (message) => {
      if (["warning", "error"].includes(message.type()))
        messages.push(message.text());
    });
    page.on("pageerror", (error) => messages.push(error.message));
    if (path === paths.at(-1)) {
      // Chromium logs expected HTTP errors on document requests. Verify the
      // server's real 404, then give its HTML a 200 wrapper for console capture.
      await page.route(new URL(path, origin).href, async (route) => {
        const response = await route.fetch();
        notFoundStatus = response.status();
        await route.fulfill({ response, status: 200 });
      });
    }
    const response = await page.goto(new URL(path, origin).href);
    assert.equal(
      notFoundStatus ?? response.status(),
      path === paths.at(-1) ? 404 : 200,
      path
    );
    const badge = page.getByRole("button", {
      name: "Reading settings",
      exact: true,
    });
    if (notFoundStatus === undefined) {
      await badge.click();
      await page.getByRole("dialog", { name: "Reading settings" }).waitFor();
      await page.keyboard.press("Escape");
      await page.locator(".settings-panel").waitFor({ state: "detached" });
    } else {
      await page.getByRole("heading", { level: 1 }).waitFor();
    }
    assert.deepEqual(messages, [], path);
    console.log("Clean console", path);
    await page.close();
  }
} finally {
  await browser.close();
}
