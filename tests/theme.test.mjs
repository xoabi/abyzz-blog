import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const css = await readFile(
  new URL("../app/globals.css", import.meta.url),
  "utf8"
);
function luminance(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map((pair) => {
    const channel = parseInt(pair, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const selector of [":root"]) {
  test(selector + " text and accent meet AA on both surfaces", () => {
    const block = css.split(selector + " {")[1].split("}")[0];
    const values = Object.fromEntries(
      [...block.matchAll(/--([\w-]+):\s*#(\w{6})/g)].map(([, key, value]) => [
        key,
        luminance(value),
      ])
    );
    for (const text of ["ink", "ink-dim", "nixie", "beta"]) {
      for (const surface of ["bg", "bg-raised"]) {
        const [a, b] = [values[text], values[surface]].sort((x, y) => y - x);
        assert.ok((a + 0.05) / (b + 0.05) >= 4.5, text + " on " + surface);
      }
      // The brightest possible white artwork uses both screen-blended layers.
      const ground = block.match(/--bg:\s*#(\w{6})/)[1];
      const maxWallpaper = ground
        .match(/\w\w/g)
        .map((pair) => {
          const channel = parseInt(pair, 16);
          return Math.ceil(255 - (255 - channel) * 0.95 * 0.87)
            .toString(16)
            .padStart(2, "0");
        })
        .join("");
      assert.ok(
        (values[text] + 0.05) / (luminance(maxWallpaper) + 0.05) >= 4.5,
        text + " over wallpaper"
      );
    }
  });
}

test("UI source uses theme tokens", async () => {
  for (const directory of ["app", "components", "lib"]) {
    for (const file of await readdir(directory, { recursive: true })) {
      if (!/\.(tsx?|svg)$/.test(file)) continue;
      const source = await readFile(path.join(directory, file), "utf8");
      // HTML metadata needs a literal colour before the stylesheet loads.
      const ground = css.match(/--bg: (#[0-9a-f]{6})/i)[1];
      const ui =
        directory === "app" && file === "layout.tsx"
          ? source.replace('themeColor: "' + ground + '"', "")
          : source;
      assert.doesNotMatch(ui, /#[\da-f]{3,8}\b|\brgba?\(/i, file);
    }
  }
});
