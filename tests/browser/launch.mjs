import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const canonical = process.env.PHASE12_CANONICAL || new URL(origin).origin;
const browser = await chromium.launch({
  executablePath: process.env.PHASE12_EXECUTABLE || undefined,
  channel: process.env.PHASE12_BROWSER || undefined,
});
try {
  const page = await browser.newPage();
  const redirect = await page.request.get(new URL("/license", origin).href, {
    maxRedirects: 0,
  });
  assert.equal(redirect.status(), 308);
  assert.equal(redirect.headers().location, "/profile");
  for (const [old, current] of [
    ["/archive", "/notes"],
    ["/archive/example-note", "/notes/example-note"],
    ["/operations", "/experiments"],
    ["/operations/example-operation", "/experiments/example-operation"],
  ]) {
    const result = await page.request.get(new URL(old, origin).href, { maxRedirects: 0 });
    assert.equal(result.status(), 308, old);
    assert.equal(result.headers().location, current);
  }
  for (const route of [
    "/",
    "/notes",
    "/notes/example-note",
    "/experiments",
    "/about",
    "/projects",
    "/projects/hybridscope",
    "/members",
    "/profile",
  ]) {
    const response = await page.goto(new URL(route, origin).href);
    assert.equal(response.status(), 200, route);
    assert.doesNotMatch(response.headers()["x-robots-tag"] ?? "", /noindex/i);
    assert.equal(await page.locator("html").getAttribute("lang"), "en", route);
    assert.doesNotMatch(await page.locator("main").innerText(), /\b\d{4}-\d{2}-\d{2}\b/, route + " visible dates");
    assert.ok(
      (await page.title()).trim().length > 0,
      route + " document title"
    );
    assert.ok(
      (
        await page.locator('meta[name="description"]').getAttribute("content")
      )?.trim(),
      route + " meta description"
    );
    const robotDirectives = await page
      .locator('meta[name="robots"], meta[name="googlebot"]')
      .evaluateAll((nodes) => nodes.map((node) => node.content));
    assert.ok(
      robotDirectives.every((value) => !/noindex/i.test(value)),
      route
    );
    const link = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    assert.equal(new URL(link).href, new URL(route, canonical).href);
    assert.equal(
      await page.locator('meta[property="og:image"]').getAttribute("content"),
      new URL("/og-image.png", canonical).href
    );
    assert.equal(
      await page
        .locator('main a[href="/experiments/example-operation"]')
        .count(),
      0,
      route
    );
    if (route === "/" || route === "/notes") {
      assert.ok(
        await page.locator('main a[href="/notes/example-note"]').count(),
        route + " lists the published note"
      );
    }
  }
  for (const route of ["/experiments/example-operation"]) {
    const response = await page.goto(new URL(route, origin).href);
    assert.equal(response.status(), 404, route);
    const directives = await page
      .locator('meta[name="robots"]')
      .evaluateAll((nodes) => nodes.map((node) => node.content));
    assert.ok(
      directives.some((content) => /\bnoindex\b/i.test(content)),
      route
    );
    assert.ok(
      directives.every((content) => !/\bindex\b/i.test(content)),
      route
    );
  }
  const sitemap = await page.request.get(new URL("/sitemap.xml", origin).href);
  assert.equal(sitemap.status(), 200);
  const xml = await sitemap.text();
  assert.ok(xml.includes(new URL("/notes", canonical).href));
  assert.ok(xml.includes(new URL("/notes/example-note", canonical).href));
  assert.doesNotMatch(
    xml,
    /example-operation|\/tags\/windows|\/tags\/testing/
  );
  const robots = await page.request.get(new URL("/robots.txt", origin).href);
  assert.equal(robots.status(), 200);
  const rules = await robots.text();
  assert.doesNotMatch(rules, /^Disallow:\s*\/\s*$/m);
  assert.ok(rules.includes(new URL("/sitemap.xml", canonical).href));
  const manifest = await (
    await page.request.get(new URL("/site.webmanifest", origin).href)
  ).json();
  assert.ok(
    manifest.icons.some(
      ({ purpose, sizes }) => purpose === "maskable" && sizes === "512x512"
    )
  );
  for (const route of [
    "/favicon.ico",
    "/icon.svg",
    "/apple-icon.png",
    "/og-image.png",
    ...manifest.icons.map(({ src }) => src),
  ]) {
    const response = await page.request.get(new URL(route, origin).href);
    assert.equal(response.status(), 200, route);
    assert.match(response.headers()["content-type"], /^image\//);
    if (route.endsWith(".png")) {
      const png = await response.body();
      const expected = {
        "/og-image.png": [1200, 630],
        "/apple-icon.png": [180, 180],
        "/icon-192.png": [192, 192],
        "/icon-512.png": [512, 512],
        "/icon-maskable.png": [512, 512],
      }[route];
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], expected);
    }
  }
  console.log(
    "Canonical links, crawler files, seven image assets and draft exclusion passed"
  );
} finally {
  await browser.close();
}
