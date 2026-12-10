import assert from "node:assert/strict";
import test from "node:test";
import { onRequest } from "../functions/_middleware.ts";

test("Pages filters and preview hosts are noindex while canonical lists remain indexable", async () => {
  const request = (url, headers = {}) =>
    onRequest({
      request: new Request(url),
      next: () => Promise.resolve(new Response("Catalogue", { headers })),
    });

  for (const [url, expected] of [
    ["https://example.test/notes?kind=take", "noindex, follow"],
    ["https://example.test/experiments/?ctf=Demo", "noindex, follow"],
    ["https://example.test/experiments", null],
    ["https://example.test/notes?utm_source=demo", null],
    ["https://preview.blog.pages.dev/notes", "noindex"],
  ]) {
    const response = await request(url);
    assert.equal(response.headers.get("X-Robots-Tag"), expected, url);
    assert.equal(await response.text(), "Catalogue");
  }

  const response = await request("https://example.test/experiments?q=demo", {
    "X-Robots-Tag": "noindex, nofollow",
  });
  assert.equal(response.headers.get("X-Robots-Tag"), "noindex, nofollow");
});
