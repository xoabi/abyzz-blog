import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const empty = process.env.PHASE12_EMPTY_MUSIC === "1";
const local = process.env.PHASE12_REAL_MEDIA === "1";
const alpha = local
  ? ["I WISH", "Distant Strangers"]
  : ["Signal A", "Signal B"];
const beta = local ? "Hacking to the Gate" : "Signal C";
const key = local ? "abyzz:player" : "abyzz:player:demo";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});

async function open(page) {
  await page.getByRole("button", { name: "Open music player" }).click();
  await page.waitForFunction(() =>
    document
      .querySelector(".lab-player-panel")
      ?.getAnimations()
      .every((animation) => animation.playState === "finished")
  );
}

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 980 },
  });
  const media = [];
  page.on("request", (request) => {
    if (request.resourceType() === "media" || /\/audio\//.test(request.url()))
      media.push(request.url());
  });
  await page.addInitScript(() => {
    const session = navigator.mediaSession;
    if (!session) return;
    const register = session.setActionHandler.bind(session);
    window.playerActions = {};
    session.setActionHandler = (action, handler) => {
      register(action, handler);
      window.playerActions[action] = handler;
    };
    window.playerAnimations = [];
    for (const event of ["animationstart", "animationend"]) {
      document.addEventListener(event, (detail) => {
        if (detail.animationName.startsWith("player-"))
          window.playerAnimations.push(detail.animationName + "/" + event);
      });
    }
  });
  await page.goto(origin);
  const player = page.getByRole("complementary", { name: "Music player" });
  const audio = page.locator("audio");
  if (empty) {
    assert.equal(await player.count(), 0);
    assert.equal(await audio.count(), 0);
    assert.equal(media.length, 0);
    console.log("Empty manifest renders no player and requests no audio");
  } else {
    const toggle = player.getByRole("button", { name: "Open music player" });
    const play = player.getByRole("button", { name: "Play", exact: true });
    const pause = player.getByRole("button", { name: "Pause", exact: true });
    const next = player.getByRole("button", { name: "Next" });
    const previous = player.getByRole("button", { name: "Previous" });
    const panel = page.locator(".lab-player-panel");
    const title = player.locator(".lab-player-credit strong");
    const seek = player.getByRole("slider", { name: "Seek" });
    const volume = player.getByRole("slider", { name: "Volume" });
    const field = (name) => player.getByRole("button", { name, exact: true });
    const settingsKey = page.getByRole("button", {
      name: "Reading settings",
      exact: true,
    });
    const settings = page.getByRole("dialog", { name: "Reading settings" });
    const waitTitle = (name) =>
      page.waitForFunction(
        (name) =>
          document.querySelector(".lab-player-credit strong")?.textContent ===
          name,
        name
      );
    const waitPlaying = () =>
      page.waitForFunction(
        () => document.querySelector(".lab-player")?.dataset.playing === "true"
      );
    const closed = () => panel.waitFor({ state: "detached" });
    const assertSilent = async () => {
      assert.deepEqual(
        await audio.evaluate((el) => [
          el.preload,
          el.autoplay,
          el.getAttribute("src"),
          el.paused,
        ]),
        ["none", false, null, true]
      );
      assert.equal(media.length, 0);
    };

    await toggle.waitFor();
    const box = await toggle.boundingBox();
    assert.deepEqual(
      [box.x, 980 - box.y - box.height, box.width, box.height],
      [16, 22, 56, 56]
    );
    await toggle.press("Enter");
    await field("Alpha").waitFor();
    assert.equal(await field("Alpha").getAttribute("aria-pressed"), "true");
    await field("Beta").click();
    await waitTitle(beta);
    await field("Alpha").click();
    await next.press("Space");
    await waitTitle(alpha[1]);
    await previous.press("Enter");
    await waitTitle(alpha[0]);
    await assertSilent();

    await play.press("Space");
    await waitPlaying();
    if (local) assert.ok(media.some((url) => url.includes("/audio/local/")));
    await page.waitForFunction(
      (title) => navigator.mediaSession.metadata?.title === title,
      alpha[0]
    );
    await page.locator("h1").click({ position: { x: 24, y: 24 } });
    await closed();
    assert.equal(await audio.evaluate((el) => el.paused), false);
    assert.ok(await toggle.evaluate((el) => el === document.activeElement));
    assert.equal(
      await toggle
        .locator("i")
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
      "lab-level"
    );
    await open(page);
    await field("Beta").click();
    await waitTitle(beta);
    await waitPlaying();
    assert.ok(await audio.evaluate((el) => el.currentTime < 2));
    await page.evaluate(() => window.playerActions.pause({ action: "pause" }));
    await play.waitFor();

    async function seekTo(seconds) {
      await seek.evaluate((element, value) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value"
        ).set.call(element, String(value));
        element.dispatchEvent(new Event("change", { bubbles: true }));
      }, seconds);
      await page.evaluate(
        (seconds) =>
          window.playerActions.seekto({ action: "seekto", seekTime: seconds }),
        seconds
      );
      await page.waitForFunction(
        (seconds) =>
          Math.abs(document.querySelector("audio").currentTime - seconds) < 0.2,
        seconds
      );
    }

    await seekTo(2);
    await field("Alpha").click();
    await waitTitle(alpha[0]);
    assert.equal(await audio.getAttribute("src"), null);
    await next.click();
    await play.click();
    await waitPlaying();
    await pause.click();
    await seekTo(4);
    await volume.press("ArrowLeft");
    assert.equal(Number(await volume.inputValue()), 0.6);

    await settingsKey.click();
    await settings.waitFor();
    await closed();
    await settings.getByRole("button", { name: "Beta red" }).click();
    await page.waitForFunction(
      () => document.documentElement.dataset.field === "Beta"
    );
    // The key stays available while settings are open. The new overlay keeps focus.
    await toggle.click();
    await settings.waitFor({ state: "detached" });
    assert.equal(await field("Alpha").getAttribute("aria-pressed"), "true");
    await field("Beta").click();
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.field),
      "Beta"
    );
    await field("Alpha").click();
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.field),
      "Beta"
    );
    await waitTitle(alpha[1]);
    await page.waitForFunction(
      (key) =>
        JSON.parse(localStorage.getItem(key)).fields.Beta.position >= 1.9,
      key
    );
    await page.keyboard.press("Escape");
    await panel
      .locator("xpath=self::*[@data-closing='true']")
      .waitFor({ state: "attached" });
    await closed();
    const animations = await page.evaluate(() => window.playerAnimations);
    for (const name of ["player-open", "player-close"])
      for (const event of ["animationstart", "animationend"])
        assert.ok(animations.includes(name + "/" + event));

    await open(page);
    await page
      .locator(".folio-nav")
      .getByRole("link", { name: /Lab Notes/ })
      .press("Enter");
    await page.waitForURL("**/archive");
    await closed();
    await open(page);
    await field("Beta").click();
    await waitTitle(beta);
    media.length = 0;
    await page.reload();
    await open(page);
    assert.equal(await field("Alpha").getAttribute("aria-pressed"), "true");
    assert.equal(await title.innerText(), alpha[1]);
    assert.equal(Number(await volume.inputValue()), 0.6);
    await assertSilent();
    await play.click();
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime >= 3.9
    );
    await pause.click();
    await field("Beta").click();
    await waitTitle(beta);
    await play.click();
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime >= 1.9
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.keyboard.press("Escape");
    await closed();
    assert.equal(
      await toggle
        .locator("i")
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
      "none"
    );
    console.log(
      "Playback, Media Session, field memory, independence, animations, outside/Esc/route closing and silent reload passed"
    );

    for (const width of [1919, 1280, 390]) {
      const context = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 980 },
        reducedMotion: "reduce",
        ...(width === 390 ? { isMobile: true, hasTouch: true } : {}),
      });
      const view = await context.newPage();
      const check = () =>
        view.waitForFunction(
          () => {
            const player = document.querySelector(".lab-player");
            const a = player.getBoundingClientRect();
            return [".folio-footer", "#scroll-ruler", ".settings-panel"].every(
              (selector) => {
                const element = document.querySelector(selector);
                if (
                  !element ||
                  getComputedStyle(element).visibility === "hidden"
                )
                  return true;
                const b = element.getBoundingClientRect();
                return (
                  a.left >= b.right ||
                  a.right <= b.left ||
                  a.top >= b.bottom ||
                  a.bottom <= b.top
                );
              }
            );
          },
          undefined,
          { timeout: 5000 }
        );
      for (const path of ["/", "/operations/example-operation"]) {
        await view.goto(new URL(path, origin).href);
        await open(view);
        await check();
        await view.evaluate(() =>
          scrollTo(0, document.documentElement.scrollHeight)
        );
        await check();
        await view
          .getByRole("button", { name: "Reading settings", exact: true })
          .click();
        await view.getByRole("dialog", { name: "Reading settings" }).waitFor();
        await view.locator(".lab-player-panel").waitFor({ state: "detached" });
        await check();
        await open(view);
        await view.locator(".settings-panel").waitFor({ state: "detached" });
        await check();
        assert.equal(
          await view.evaluate(() => document.documentElement.scrollWidth),
          width
        );
      }
      console.log(width + "px: player, settings, ruler and footer clear");
      await context.close();
    }
  }
} finally {
  await browser.close();
}
