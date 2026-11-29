import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

// Use a local fixture with both sample articles published, code fences in both,
// a shared windows tag, and a test contact address.
const baseURL = process.env.PHASE8_URL ?? "http://127.0.0.1:3000";
const artifactDir = resolve(process.env.PHASE8_ARTIFACTS ?? ".dist/phase8");
const channel = process.env.PHASE8_BROWSER || undefined;
const email = process.env.PHASE8_EMAIL ?? "phase8@example.invalid";
const routes = [
  { path: "/", name: "home", title: "abyzz" },
  { path: "/archive", name: "lab-notes", title: "Lab Notes" },
  {
    path: "/archive/example-note",
    name: "post",
    title: "Windows Prefetch Notes",
    post: true,
  },
  { path: "/operations", name: "experiments", title: "Experiments" },
  {
    path: "/operations/example-operation",
    name: "experiment",
    title: "Example Operation",
    post: true,
  },
  { path: "/about", name: "about", title: "Abijith Anna" },
  { path: "/projects", name: "gadgets", title: "Gadgets" },
  { path: "/about#d-mail", name: "d-mail", title: "Abijith Anna" },
  { path: "/license", name: "profile", title: "Abijith Anna" },
  {
    path: "/tags/windows",
    name: "attractor-field",
    title: "Attractor field: windows",
  },
  {
    path: "/missing-phase-eight",
    name: "404",
    title: "This worldline doesn't exist.",
    status: 404,
  },
];
const colorSchemes = ["dark", "light"];
const widths = [390, 1280];
const report = { baseURL, routes: [], scenarios: [], issues: [] };

function record(condition, label, failure) {
  if (!condition) report.issues.push({ label, failure });
}

async function installPaintProbe(context) {
  await context.addInitScript(() => {
    window.__themePaint = {
      mutations: [],
      firstContentfulPaint: null,
      bootFinished: false,
    };
    const observer = new MutationObserver((mutations) => {
      if (
        mutations.some(
          ({ target, attributeName, oldValue }) =>
            target.id === "page-content" &&
            attributeName === "data-booting" &&
            oldValue === "true" &&
            target.dataset.booting === "false"
        )
      ) {
        window.__themePaint.bootFinished = true;
      }
      const theme = document.documentElement?.dataset.theme;
      if (!theme) return;
      const values = window.__themePaint.mutations;
      if (values.at(-1) !== theme) values.push(theme);
    });
    observer.observe(document, {
      attributeFilter: ["data-theme", "data-booting"],
      attributeOldValue: true,
      subtree: true,
    });
    const paints = new PerformanceObserver((list) => {
      if (
        !list.getEntries().some(({ name }) => name === "first-contentful-paint")
      )
        return;
      const root = document.documentElement;
      window.__themePaint.firstContentfulPaint = {
        theme: root.dataset.theme,
        scheme: getComputedStyle(root).colorScheme,
        background: getComputedStyle(document.body).backgroundColor,
      };
      paints.disconnect();
    });
    paints.observe({ type: "paint", buffered: true });
  });
}

async function themeSnapshot(page) {
  await page.waitForFunction(() => window.__themePaint?.firstContentfulPaint);
  return page.evaluate(() => {
    const root = document.documentElement;
    const background = getComputedStyle(document.body).backgroundColor;
    return {
      theme: root.dataset.theme,
      scheme: getComputedStyle(root).colorScheme,
      background,
      token: getComputedStyle(root).getPropertyValue("--bg").trim(),
      meta: document.querySelector('meta[name="theme-color"]')?.content,
      ...window.__themePaint,
    };
  });
}

function verifyFirstPaint(snapshot, expected, label) {
  record(
    snapshot.theme === expected,
    label,
    "Resolved theme is " + snapshot.theme
  );
  record(
    snapshot.scheme === expected,
    label,
    "Native color-scheme is " + snapshot.scheme
  );
  record(
    snapshot.token === snapshot.meta,
    label,
    "Theme-color meta differs from the background token"
  );
  record(
    snapshot.mutations.every((value) => value === expected) &&
      snapshot.firstContentfulPaint.theme === expected &&
      snapshot.firstContentfulPaint.scheme === expected &&
      snapshot.firstContentfulPaint.background === snapshot.background,
    label,
    "A different theme was painted: " + JSON.stringify(snapshot)
  );
}

async function inspectPage(page) {
  return page.evaluate(() => {
    const main = document.querySelector("main#main-content");
    const root = document.documentElement;
    const CSS = getComputedStyle(root);
    const texture = document.querySelector(".page-texture");
    const meter = document.querySelector("header button.divergence-meter");
    const meterArt = meter?.querySelector('svg[aria-hidden="true"]');
    const meterPalette = meterArt && getComputedStyle(meterArt);
    const meterFilament = meterPalette
      ?.getPropertyValue("--meter-filament")
      .trim();
    const meterWindow = meterPalette?.getPropertyValue("--meter-window").trim();
    const activeStop = document.querySelector(
      ".worldline-spine [aria-current='location']"
    );
    const ctx = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });

    function rgb(value) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
    }

    function luminance(color) {
      return rgb(color).reduce((sum, byte, index) => {
        const channel = byte / 255;
        const linear =
          channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4;
        return sum + linear * [0.2126, 0.7152, 0.0722][index];
      }, 0);
    }

    function contrast(text, surface) {
      const values = [luminance(text), luminance(surface)].sort(
        (a, b) => b - a
      );
      return (values[0] + 0.05) / (values[1] + 0.05);
    }

    const syntaxColors = [
      ...new Map(
        [...document.querySelectorAll("main pre code span")]
          .filter((element) => element.textContent.trim() !== "")
          .map((element) => {
            const text = getComputedStyle(element).color;
            // The code and pre are transparent over the shared block surface.
            const blockSurface = getComputedStyle(
              element.closest("pre").parentElement
            );
            return [text, contrast(text, blockSurface.backgroundColor)];
          })
      ),
    ];
    const badTargets = [
      ...document.querySelectorAll(
        ".site-header a[href], .site-header button, .worldline-spine a[href], .site-footer a[href], button, .button, .home-card, main a.text-link"
      ),
    ].flatMap((element) => {
      const box = element.getBoundingClientRect();
      if (
        !box.width ||
        !box.height ||
        (box.width >= 43.9 && box.height >= 43.9)
      )
        return [];
      return [
        {
          name:
            element.getAttribute("aria-label") ?? element.textContent.trim(),
          width: box.width,
          height: box.height,
        },
      ];
    });

    return {
      hasMain: Boolean(main),
      mainCount: document.querySelectorAll("main").length,
      hasHeader: Boolean(document.querySelector("body header.site-header")),
      hasFooter: Boolean(document.querySelector("body footer.site-footer")),
      width: root.clientWidth,
      scrollWidth: root.scrollWidth,
      spine: activeStop?.getAttribute("href"),
      spineTarget:
        activeStop &&
        Boolean(
          document.getElementById(decodeURIComponent(activeStop.hash.slice(1)))
        ),
      meterContrast:
        window.CSS.supports("color", meterFilament) &&
        window.CSS.supports("color", meterWindow) &&
        contrast(meterFilament, meterWindow),
      contrast: Object.fromEntries(
        ["--ink", "--ink-dim", "--nixie"].flatMap((color) =>
          ["--bg", "--bg-raised"].map((background) => [
            color + "/" + background,
            contrast(
              CSS.getPropertyValue(color).trim(),
              CSS.getPropertyValue(background).trim()
            ),
          ])
        )
      ),
      grain: texture && getComputedStyle(texture, "::before").opacity,
      scanlines:
        texture && getComputedStyle(texture, "::after").display !== "none",
      textureDisplay: texture && getComputedStyle(texture).display,
      brokenImages: [...document.images]
        .filter((image) => image.complete && !image.naturalWidth)
        .map((image) => image.src),
      codeBlocks: main?.querySelectorAll("pre code").length ?? 0,
      syntaxColors,
      badTargets,
      canvases: document.querySelectorAll("canvas").length,
      postProgress:
        main?.querySelector("[data-post]") &&
        document.querySelector(".scroll-progress")?.getBoundingClientRect().top,
    };
  });
}

async function verifyKeyboard(page, label) {
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => {
    const active = document.activeElement;
    return {
      name: active?.textContent.trim(),
      ring: active && getComputedStyle(active).outlineWidth,
      visible: active?.getBoundingClientRect().left > 0,
    };
  });
  record(
    focused.name === "Skip to main content" &&
      focused.ring === "2px" &&
      focused.visible,
    label,
    "Skip link did not receive a visible 2 px focus ring: " +
      JSON.stringify(focused)
  );
  if (focused.name === "Skip to main content") {
    await page.keyboard.press("Enter");
    record(
      await page.evaluate(() => document.activeElement?.id === "main-content"),
      label,
      "Skip link did not focus main"
    );
  }
}

async function inspectRoutes(browser) {
  for (const colorScheme of colorSchemes) {
    for (const width of widths) {
      const mobile = width < 768;
      const context = await browser.newContext({
        colorScheme,
        viewport: { width, height: mobile ? 844 : 900 },
        hasTouch: mobile,
        isMobile: mobile,
        deviceScaleFactor: 1,
        reducedMotion: "no-preference",
      });
      context.setDefaultTimeout(6_000);
      await installPaintProbe(context);
      try {
        for (const route of routes) {
          const page = await context.newPage();
          const label = colorScheme + " / " + width + " / " + route.path;
          const start = report.issues.length;
          page.on("pageerror", (error) => record(false, label, String(error)));
          try {
            const response = await page.goto(
              new URL(route.path, baseURL).href,
              { waitUntil: "load" }
            );
            record(
              response?.status() === (route.status ?? 200),
              label,
              "Unexpected HTTP " + response?.status()
            );
            const heading = page.locator("main#main-content h1");
            const headingText = await heading.innerText();
            record(
              headingText === route.title,
              label,
              "Unexpected heading: " + headingText
            );
            verifyFirstPaint(await themeSnapshot(page), colorScheme, label);
            await page.evaluate(() => document.fonts.ready);
            if (!route.title.includes(" ")) {
              const lines = await heading.evaluate((element) => {
                const text = document.createRange();
                text.selectNodeContents(element);
                return new Set([...text.getClientRects()].map(({ top }) => top))
                  .size;
              });
              record(lines === 1, label, "A one-word page heading was split");
            }
            await page.waitForFunction(
              () =>
                window.__themePaint.bootFinished &&
                document.querySelector("header .divergence-meter")
                  ?.dataset.reading === "1.048596"
            );

            if (route.status === 404) {
              const errorMeter = page.getByRole("img", {
                name: "Worldline divergence 0.000000",
                exact: true,
              });
              await verifyMeterArtwork(errorMeter, "0.000000");
            }

            if (!mobile) {
              await page
                .locator(".worldline-spine [aria-current='location']")
                .waitFor();
            }
            if (route.name === "d-mail") {
              const link = page.getByRole("link", { name: "Send D-Mail" });
              record(
                (await link.getAttribute("href")) === "mailto:" + email,
                label,
                "D-Mail target differs from the fixture address"
              );
              await link.scrollIntoViewIfNeeded();
            }
            const details = await inspectPage(page);
            record(
              details.hasMain &&
                details.mainCount === 1 &&
                details.hasHeader &&
                details.hasFooter,
              label,
              "Missing or duplicate landmark"
            );
            record(
              details.width === width && details.scrollWidth <= width,
              label,
              "Horizontal overflow: " + details.scrollWidth
            );
            record(
              mobile ? !details.spine : details.spineTarget,
              label,
              "Spine visibility or active anchor is incorrect"
            );
            record(
              details.brokenImages.length === 0,
              label,
              "Broken images: " + details.brokenImages.join(", ")
            );
            record(
              details.badTargets.length === 0,
              label,
              "Small targets: " + JSON.stringify(details.badTargets)
            );
            record(
              details.meterContrast >= 4.5,
              label,
              "Meter contrast is " + details.meterContrast
            );
            record(
              Object.values(details.contrast).every((ratio) => ratio >= 4.5),
              label,
              "Text palette contrast: " + JSON.stringify(details.contrast)
            );
            record(
              details.grain === (colorScheme === "dark" ? "0.04" : "0.025"),
              label,
              "Incorrect grain opacity"
            );
            record(
              details.scanlines === (colorScheme === "dark"),
              label,
              "Incorrect scanline visibility"
            );
            record(
              details.canvases <= 1,
              label,
              "Multiple canvases before interaction"
            );
            if (route.post) {
              record(
                details.postProgress === 0,
                label,
                "Post reading progress is not at the top edge"
              );
              record(
                details.syntaxColors.length > 1,
                label,
                "Fenced code has no syntax color differentiation"
              );
              record(
                details.syntaxColors.every(([, ratio]) => ratio >= 4.5),
                label,
                "Syntax palette contrast: " +
                  JSON.stringify(details.syntaxColors)
              );
            }

            const artifact =
              [colorScheme, width, route.name].join("-") + ".png";
            await page.screenshot({
              path: join(artifactDir, artifact),
              fullPage: route.name !== "d-mail",
              animations: "disabled",
            });
            if (!route.path.includes("#")) await verifyKeyboard(page, label);
            report.routes.push({
              label,
              artifact,
              details,
              passed: report.issues.length === start,
            });
          } catch (error) {
            record(false, label, String(error));
            report.routes.push({ label, passed: false });
          } finally {
            await page.close();
          }
        }
      } finally {
        await context.close();
      }
    }
  }
}

async function verifyMeterArtwork(meter, reading, bonxReady = true) {
  assert.equal(await meter.getAttribute("data-reading"), reading);
  const art = meter.locator('svg[aria-hidden="true"]');
  assert.equal(await art.count(), 1, "Meter needs one decorative inline SVG");
  await meter
    .locator(`svg[data-bonx-ready="${bonxReady}"]`)
    .waitFor({ timeout: 5000 });
  assert.equal(await art.locator(".meter-cell").count(), 8);
  const cathodes = art.locator(".meter-cell use.meter-digit");
  assert.equal(await cathodes.count(), 8);
  const missingDefinitions = await cathodes.evaluateAll((uses) =>
    uses
      .map((use) => use.getAttribute("href"))
      .filter(
        (href) => !href?.startsWith("#") || !document.getElementById(href.slice(1))
      )
  );
  assert.deepEqual(missingDefinitions, []);

  if (bonxReady) {
    const loadedLayers = await art.evaluate(() =>
      [...document.fonts]
        .filter(({ status }) => status === "loaded")
        .map(({ family }) => family.replace(/^["']|["']$/g, ""))
        .filter((family) => family.startsWith("BONX Meter "))
        .sort()
    );
    assert.deepEqual(loadedLayers, [
      "BONX Meter Frame",
      "BONX Meter Medium",
      "BONX Meter Silhouette",
    ]);
  }
}

async function assertTheme(page, mode, theme) {
  await page.waitForFunction(
    ([mode, theme]) => {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      return (
        root.dataset.theme === theme &&
        document.querySelector(".header-theme")?.dataset.mode === mode &&
        style.colorScheme === theme &&
        document.querySelector('meta[name="theme-color"]')?.content ===
          style.getPropertyValue("--bg").trim()
      );
    },
    [mode, theme],
    { polling: 50 }
  );
}

async function runScenario(name, action) {
  const start = report.issues.length;
  try {
    await action();
  } catch (error) {
    record(false, name, String(error));
  }
  report.scenarios.push({ name, passed: report.issues.length === start });
}

async function verifyScenarios(browser) {
  await runScenario(
    "Stored choice before hydration and first paint",
    async () => {
      for (const os of colorSchemes) {
        const expected = os === "dark" ? "light" : "dark";
        const context = await browser.newContext({ colorScheme: os });
        await installPaintProbe(context);
        try {
          await context.addInitScript(
            (value) => localStorage.setItem("abyzz:theme", value),
            expected
          );
          await context.route(/\/_next\/static\/.*\.js(?:\?|$)/, (route) =>
            route.abort()
          );
          const page = await context.newPage();
          await page.goto(new URL("/archive/example-note", baseURL).href);
          verifyFirstPaint(
            await themeSnapshot(page),
            expected,
            "Stored " + expected + " over " + os + " OS"
          );
          await page.reload();
          verifyFirstPaint(
            await themeSnapshot(page),
            expected,
            "Hard reload with stored " + expected
          );
        } finally {
          await context.close();
        }
      }
    }
  );

  await runScenario("Theme toggle, OS updates, and two-tab sync", async () => {
    const context = await browser.newContext({
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    await installPaintProbe(context);
    try {
      const first = await context.newPage();
      const second = await context.newPage();
      await Promise.all([
        first.goto(baseURL),
        second.goto(new URL("/operations/example-operation", baseURL).href),
      ]);
      const toggle = first.getByRole("button", { name: /^Theme:/ });
      await assertTheme(first, "system", "light");
      await assertTheme(second, "system", "light");
      await first.emulateMedia({ colorScheme: "dark" });
      await assertTheme(first, "system", "dark");
      await toggle.click();
      await assertTheme(first, "dark", "dark");
      await assertTheme(second, "dark", "dark");
      assert.match(
        await toggle.getAttribute("aria-label"),
        /Dark \(Alpha\).*Light \(Beta\)/
      );
      await toggle.click();
      await assertTheme(first, "light", "light");
      await assertTheme(second, "light", "light");
      await first.reload();
      verifyFirstPaint(
        await themeSnapshot(first),
        "light",
        "Explicit theme reload"
      );
      await toggle.click();
      await assertTheme(first, "system", "dark");
      await assertTheme(second, "system", "light");
      await second.emulateMedia({ colorScheme: "dark" });
      await assertTheme(second, "system", "dark");
    } finally {
      await context.close();
    }
  });

  await runScenario("Meter rolls and settles on known worldlines", async () => {
    const context = await browser.newContext({
      colorScheme: "dark",
      reducedMotion: "no-preference",
    });
    await installPaintProbe(context);
    try {
      const page = await context.newPage();
      await page.goto(baseURL);
      await page.waitForFunction(() => window.__themePaint.bootFinished);
      const meter = page.getByRole("button", { name: /^Worldline divergence/ });
      await verifyMeterArtwork(meter, "1.048596");
      assert.equal(
        await meter
          .locator('[role="img"][aria-label="Worldline divergence 1.048596"]')
          .count(),
        1
      );
      await meter.evaluate((element) => {
        window.__meterReadings = [];
        const observer = new MutationObserver(() => {
          window.__meterReadings.push(element.dataset.reading);
        });
        observer.observe(element, { attributeFilter: ["data-reading"] });
      });

      async function assertRoll(activate, expected, action) {
        await page.evaluate(() => {
          window.__meterReadings.length = 0;
        });
        await activate();
        await page.waitForFunction((value) => {
          const element = document.querySelector("header .divergence-meter");
          return (
            element?.dataset.scrambling === "false" &&
            element.dataset.reading === value
          );
        }, expected);
        const readings = await page.evaluate(() => window.__meterReadings);
        assert.ok(
          readings.some(
            (reading) =>
              /^\d\.\d{6}$/.test(reading) &&
              reading !== "1.048596" &&
              reading !== "0.571024"
          ),
          `${action} should roll before ${expected}. Readings: ${readings.join(", ")}`
        );
      }

      await assertRoll(() => meter.click(), "0.571024", "Click");
      await assertRoll(() => meter.press("Enter"), "1.048596", "Enter");
      await assertRoll(() => meter.click(), "0.571024", "Second click");
      const labNotes = page
        .getByRole("navigation", { name: "Primary" })
        .getByRole("link", { name: "Lab Notes", exact: true });
      await assertRoll(() => labNotes.click(), "1.048596", "Navigation");
      await page.waitForURL("**/archive");
    } finally {
      await context.close();
    }
  });

  await runScenario("Meter stays usable when webfonts fail", async () => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    try {
      await context.route("**/*", (route) =>
        route.request().resourceType() === "font"
          ? route.abort()
          : route.continue()
      );
      const page = await context.newPage();
      await page.goto(baseURL);
      await page.waitForFunction(
        () =>
          [...document.fonts].some(
            ({ family, status }) =>
              family.includes("BONX Meter ") && status === "error"
          ),
        undefined,
        { timeout: 5000 }
      );
      const meter = page.getByRole("button", { name: /^Worldline divergence/ });
      await verifyMeterArtwork(meter, "1.048596", false);
      await meter.click();
      await verifyMeterArtwork(meter, "0.571024", false);
      const visibleCathodes = await meter
        .locator("use.meter-digit")
        .evaluateAll((digits) =>
          digits.every((digit) => {
            const { width, height } = digit.getBBox();
            return width > 0 && height > 0;
          })
        );
      assert.ok(visibleCathodes, "Fallback cathodes should still draw");
    } finally {
      await context.close();
    }
  });

  await runScenario("Reduced-motion effects and code copy", async () => {
    const context = await browser.newContext({
      colorScheme: "light",
      viewport: { width: 1280, height: 850 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    try {
      const page = await context.newPage();
      const effects = [];
      page.on("request", (request) => {
        if (request.url().includes("/sakuga-vfx/")) effects.push(request.url());
      });
      await page.goto(baseURL);
      const brand = page.getByRole("link", { name: "abyzz home" });
      await brand.hover();
      await page.waitForFunction(() =>
        document.querySelector("[data-reticle-locked]")
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForFunction(() => {
        const reticle = document.querySelector("[data-target-reticle]");
        return (
          !document.querySelector("[data-reticle-locked]") &&
          (!reticle || getComputedStyle(reticle).display === "none") &&
          getComputedStyle(document.querySelector(".page-texture")).display ===
            "none" &&
          !document.documentElement.classList.contains("lenis")
        );
      });
      const meter = page.getByRole("button", { name: /^Worldline divergence/ });
      await meter.click();
      assert.equal(await meter.getAttribute("data-scrambling"), "false");
      assert.equal(await meter.getAttribute("data-reading"), "0.571024");
      assert.equal(
        await meter.evaluate((element) =>
          element.getAnimations({ subtree: true }).some(
            (animation) => animation.playState === "running"
          )
        ),
        false
      );
      await page.getByRole("link", { name: "Read Lab Notes" }).click();
      await page.waitForURL("**/archive");
      assert.equal(effects.length, 0);
      await page
        .getByRole("main")
        .getByRole("link", { name: "Windows Prefetch Notes" })
        .click();
      await page.waitForURL("**/archive/example-note");
      const copy = page.getByRole("button", { name: "Copy code" }).first();
      await copy.click();
      await page.getByText("Copied", { exact: true }).waitFor();
      const code = await page.locator("main pre code").first().textContent();
      const clipboard = await page.evaluate(() => navigator.clipboard.readText());
      assert.equal(
        clipboard.replace(/\r\n/g, "\n"),
        code.replace(/\r\n/g, "\n")
      );
    } finally {
      await context.close();
    }
  });

  await runScenario("Reduced motion from first paint", async () => {
    const context = await browser.newContext({
      colorScheme: "dark",
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 850 },
    });
    await installPaintProbe(context);
    try {
      const page = await context.newPage();
      await page.goto(baseURL);
      await page.waitForFunction(
        () => sessionStorage.getItem("abyzz:booted") === "1"
      );
      const state = await page.evaluate(() => ({
        booting: document.querySelector("#page-content")?.dataset.booting,
        bootRan: window.__themePaint.bootFinished,
        texture: getComputedStyle(document.querySelector(".page-texture")).display,
        lenis: document.documentElement.classList.contains("lenis"),
        reticle: Boolean(document.querySelector("[data-target-reticle]")),
      }));
      assert.deepEqual(state, {
        booting: "false",
        bootRan: false,
        texture: "none",
        lenis: false,
        reticle: false,
      });
      verifyFirstPaint(await themeSnapshot(page), "dark", "Reduced motion");
    } finally {
      await context.close();
    }
  });

  await runScenario("Route metadata and browser assets", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(baseURL);
      const declared = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            'link[rel*="icon"], link[rel="manifest"], meta[property="og:image"], meta[name="twitter:image"]'
          ),
          (element) =>
            element.getAttribute("href") ?? element.getAttribute("content")
        )
      );
      const assets = new Set(
        declared
          .filter(Boolean)
          .map((value) => new URL(value, baseURL).pathname)
      );
      for (const path of ["/robots.txt", "/sitemap.xml"]) assets.add(path);
      for (const path of assets) {
        const response = await page.request.get(new URL(path, baseURL).href);
        record(
          response.ok(),
          "Assets",
          path + " returned HTTP " + response.status()
        );
        if (!response.ok() || !path.endsWith(".webmanifest")) continue;
        const manifest = await response.json();
        for (const icon of manifest.icons ?? []) {
          const image = await page.request.get(new URL(icon.src, baseURL).href);
          record(
            image.ok(),
            "Assets",
            icon.src + " returned HTTP " + image.status()
          );
        }
      }
    } finally {
      await page.close();
    }
  });
}

await mkdir(artifactDir, { recursive: true });
const browser = await chromium.launch({ channel });
try {
  await inspectRoutes(browser);
  await verifyScenarios(browser);
} finally {
  await browser.close();
  await writeFile(
    join(artifactDir, "theme-matrix.json"),
    JSON.stringify(report, null, 2) + "\n"
  );
}

const passed = report.routes.filter((route) => route.passed).length;
console.log(
  "Route combinations passing: " + passed + " of " + report.routes.length
);
for (const { name, passed: ok } of report.scenarios)
  console.log((ok ? "PASS " : "FAIL ") + name);
for (const { label, failure } of report.issues)
  console.error(label + ": " + failure);
if (report.issues.length > 0) process.exitCode = 1;
