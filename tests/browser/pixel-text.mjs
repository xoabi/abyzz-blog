import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { browserArtifacts } from "./artifacts.mjs";

const origin = process.env.PHASE12_URL ?? "http://localhost:3000";
const candidateDirectory = process.env.PIXEL_FONT_CANDIDATES;
const browser = await chromium.launch({
  executablePath: process.env.PHASE12_EXECUTABLE || undefined,
});
const output = browserArtifacts("pixel-text");
const candidates = candidateDirectory ? ["handjet", "pixelify", "tiny5"] : [];

async function measure(png, rows, density) {
  const { data, info } = await sharp(png)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return Object.fromEntries(
    rows.map(({ name, y, height }) => {
      let ink = 0;
      let solid = 0;
      for (
        let row = Math.ceil(y * density);
        row < Math.floor((y + height) * density);
        row++
      ) {
        for (let x = 0; x < info.width; x++) {
          const pixel = data[row * info.width + x];
          if (pixel < 250) ink++;
          if (pixel <= 5) solid++;
        }
      }
      return [name, ink ? Math.round((1000 * solid) / ink) / 10 : null];
    })
  );
}

async function paint(density, zoom) {
  // Desktop Chromium page zoom changes CSS viewport size and effective DPR.
  const ratio = (density * zoom) / 100;
  const page = await browser.newPage({
    viewport: {
      width: Math.round((1280 * 100) / zoom),
      height: Math.round((940 * 100) / zoom),
    },
    deviceScaleFactor: ratio,
    reducedMotion: "reduce",
  });
  try {
    await page.goto(new URL("/about", origin).href);
    await page.evaluate(() => document.fonts.ready);
    const contact = await page
      .locator(".d-mail-ticket .stub")
      .first()
      .evaluate((el) => {
        const { fontFamily, fontSize, fontWeight, letterSpacing } =
          getComputedStyle(el);
        return {
          name: "ticket",
          text: "Send D-Mail",
          fontFamily,
          fontSize,
          fontWeight,
          letterSpacing,
        };
      });
    await page.goto(origin);
    await page
      .getByRole("button", { name: "Reading settings", exact: true })
      .click();
    await page.locator(".settings-panel[open]").waitFor();
    const panel = await page
      .locator(".settings-panel .settings-key")
      .last()
      .evaluate((el) => {
        const { fontFamily, fontSize, fontWeight, letterSpacing } =
          getComputedStyle(el);
        return {
          name: "settings",
          text: "Reading settings",
          fontFamily,
          fontSize,
          fontWeight,
          letterSpacing,
        };
      });
    await page.keyboard.press("Escape");
    await page.locator(".lab-player-toggle").click();
    await page.locator(".lab-player-credit").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const samples = await page.evaluate(() => {
      const read = (name, selector, text) => {
        const element = document.querySelector(selector);
        const { fontFamily, fontSize, fontWeight, letterSpacing } =
          getComputedStyle(element);
        const { x, y } = element.getBoundingClientRect();
        return {
          name,
          text,
          fontFamily,
          fontSize,
          fontWeight,
          letterSpacing,
          x,
          y,
        };
      };
      const latin = [
        read(
          "nav",
          ".folio-nav a",
          "Lab Notes   Experiments   Gadgets   About   D-Mail"
        ),
        read("chip", ".lab-player-fields .lab-player-key", "Alpha"),
        read("tag", ".tag-paper p", "Examiner: Abijith Anna"),
        read("player", ".lab-player-credit", "ONEFOUR feat. The Kid LAROI"),
      ];
      const numeric = read(
        "doto",
        ".folio-nav .index-number",
        "01 02 03 04 05"
      );
      const japanese = { ...latin[0], name: "ja", text: "日本語の表示" };
      return [...latin, numeric, japanese];
    });
    for (const face of ["site", ...candidates]) {
      let font = "";
      if (face === "pixelify" || face === "tiny5") {
        const bytes = await readFile(join(candidateDirectory, face + ".woff2"));
        font = bytes.toString("base64");
      }
      const rows = await page.evaluate(
        async ({ samples, face, font, ratio }) => {
          if (font) {
            const resource = new FontFace(
              "Pixel probe",
              `url(data:font/woff2;base64,${font})`
            );
            document.fonts.add(await resource.load());
          }
          document.querySelector("#pixel-probes")?.remove();
          const probe = document.createElement("div");
          probe.id = "pixel-probes";
          Object.assign(probe.style, {
            position: "fixed",
            zIndex: "2147483647",
            top: "0",
            left: "0",
            background: "white",
            color: "black",
            width: "480px",
            textShadow: "none",
          });
          for (const {
            name,
            text,
            fontFamily,
            fontSize,
            fontWeight,
            letterSpacing,
            x = 0,
            y = 0,
          } of samples) {
            const row = document.createElement("div");
            row.dataset.name = name;
            row.style.height = "36px";
            const label = document.createElement("span");
            const special = name === "doto" || name === "ja";
            const grid = face === "tiny5" ? 8 : face === "pixelify" ? 10 : 17;
            const snapped =
              Math.max(
                grid,
                Math.round((parseFloat(fontSize) * ratio) / grid) * grid
              ) / ratio;
            Object.assign(label.style, {
              display: "inline-block",
              fontFamily: font && !special ? "Pixel probe" : fontFamily,
              fontSize:
                face === "site" || special
                  ? fontSize
                  : (face === "handjet" ? snapped / 1.29625 : snapped) + "px",
              fontWeight: font && !special ? "400" : fontWeight,
              lineHeight: "30px",
              letterSpacing: face === "site" || special ? letterSpacing : "0",
              fontSynthesis: face === "site" ? "auto" : "none",
              textRendering: face === "site" ? "auto" : "optimizeSpeed",
              marginLeft: face === "site" ? (x % 1) + "px" : "0",
              marginTop: face === "site" ? (y % 1) + "px" : "0",
              transform:
                face === "site" &&
                name === "tag" &&
                document.querySelector(".tag-hanger")
                  ? getComputedStyle(document.querySelector(".tag-hanger"))
                      .transform
                  : "none",
            });
            label.textContent = text;
            row.append(label);
            probe.append(row);
          }
          document.body.append(probe);
          await document.fonts.ready;
          return Array.from(probe.children, (node) => ({
            name: node.dataset.name,
            y: node.getBoundingClientRect().y,
            height: node.getBoundingClientRect().height,
          }));
        },
        { samples: [...samples, contact, panel], face, font, ratio }
      );
      const png = await page
        .locator("#pixel-probes")
        .screenshot({ scale: "device" });
      const scores = await measure(png, rows, ratio);
      assert.ok(scores.nav !== null);
      if ((density === 1.25 || density === 1.5) && zoom === 100) {
        await sharp(png)
          .resize({ width: 960, withoutEnlargement: true })
          .png()
          .toFile(join(output, `${density}-${zoom}-${face}.png`));
      }
      console.log(JSON.stringify({ density, zoom, face, scores }));
      if (font)
        await page.evaluate(() => {
          for (const face of document.fonts)
            if (face.family.replaceAll('"', "") === "Pixel probe")
              document.fonts.delete(face);
        });
    }
  } finally {
    await page.close();
  }
}

try {
  for (const density of [1, 1.25, 1.5, 2]) {
    for (const zoom of [90, 100, 110]) await paint(density, zoom);
  }
} finally {
  await browser.close();
}
