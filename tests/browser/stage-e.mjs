import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const empty = process.env.PHASE12_EMPTY_MUSIC === "1";
const real = process.env.PHASE12_REAL_MEDIA === "1";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});

try {
  if (empty) {
    const page = await browser.newPage();
    await page.goto(origin);
    assert.equal(await page.locator(".lab-player, audio").count(), 0);
    await page.goto(new URL("/about", origin).href);
    assert.equal(
      await page.getByRole("heading", { name: "Music", exact: true }).count(),
      0
    );
    console.log("Empty manifest: no player, audio element, or music credits");
  } else {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 980 },
    });
    const requests = [];
    page.on("request", (request) => {
      if (request.resourceType() === "media" || /\/audio\//.test(request.url()))
        requests.push(request.url());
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
    });
    await page.goto(origin);
    const player = page.getByRole("complementary", { name: "Music player" });
    const toggle = player.getByRole("button", { name: "Open music player" });
    const close = player.getByRole("button", { name: "Close music player" });
    const play = player.getByRole("button", { name: "Play", exact: true });
    const pause = player.getByRole("button", { name: "Pause", exact: true });
    const audio = page.locator("audio");
    const animation = () =>
      player
        .locator(".lab-player-equaliser i")
        .first()
        .evaluate((el) => getComputedStyle(el).animationName);
    await toggle.waitFor();
    assert.equal(await animation(), "none");
    await toggle.press("Enter");
    const next = player.getByRole("button", { name: "Next" });
    const previous = player.getByRole("button", { name: "Previous" });
    await next.press("Space");
    await player.getByText("Signal B", { exact: true }).waitFor();
    await previous.press("Enter");
    await player.getByText("Signal A", { exact: true }).waitFor();
    const noAudioBeforePlay = async () => {
      assert.deepEqual(
        await audio.evaluate((el) => [
          el.preload,
          el.autoplay,
          el.getAttribute("src"),
          el.paused,
          el.readyState,
        ]),
        ["none", false, null, true, 0]
      );
      assert.deepEqual(requests, [], "network media only after Play");
    };
    await noAudioBeforePlay();
    await play.press("Space");
    await page.waitForFunction(
      () => document.querySelector(".lab-player").dataset.playing === "true"
    );
    if (real) assert.ok(requests.some((url) => /\/audio\//.test(url)));
    await page.waitForFunction(
      () => navigator.mediaSession.metadata?.title === "Signal A"
    );
    assert.equal(
      await page.evaluate(() => navigator.mediaSession.playbackState),
      "playing"
    );
    await close.press("Enter");
    assert.equal(await animation(), "lab-level");
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await animation(), "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await toggle.press("Enter");
    await pause.press("Space");
    await page.waitForFunction(
      () =>
        document.querySelector("audio").paused &&
        navigator.mediaSession.playbackState === "paused"
    );

    await page.evaluate(() =>
      window.playerActions.nexttrack({ action: "nexttrack" })
    );
    await player.getByText("Signal B", { exact: true }).waitFor();
    await page.waitForFunction(
      () => navigator.mediaSession.metadata?.title === "Signal B"
    );
    assert.equal(await audio.getAttribute("src"), null);
    await play.click();
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime > 0
    );
    await page.evaluate(() => window.playerActions.pause({ action: "pause" }));
    await play.waitFor();
    const seek = player.getByRole("slider", { name: "Seek" });
    const seekBox = await seek.boundingBox();
    await seek.click({
      position: { x: Math.round(seekBox.width * 0.54), y: seekBox.height / 2 },
    });
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime >= 5
    );
    const beforeArrow = await audio.evaluate((el) => el.currentTime);
    await seek.press("ArrowRight");
    assert.ok((await audio.evaluate((el) => el.currentTime)) > beforeArrow);
    const volume = player.getByRole("slider", { name: "Volume" });
    await volume.press("ArrowLeft");
    await volume.press("ArrowLeft");
    assert.equal(Number(await volume.inputValue()), 0.55);
    assert.equal(await audio.evaluate((el) => el.volume), 0.55);

    const stored = await page.evaluate(
      (real) =>
        JSON.parse(
          localStorage.getItem(real ? "abyzz:player" : "abyzz:player:demo")
        ),
      real
    );
    requests.length = 0;
    await page.reload();
    await toggle.press("Enter");
    await player.getByText("Signal B", { exact: true }).waitFor();
    assert.equal(Number(await volume.inputValue()), 0.55);
    await noAudioBeforePlay();
    const afterReload = await page.evaluate(
      () => document.querySelector("audio").volume
    );
    assert.equal(afterReload, 0.55);
    await play.press("Enter");
    await page.waitForFunction((position) => {
      const audio = document.querySelector("audio");
      return (
        audio.currentTime >= position - 0.1 &&
        audio.currentTime < position + 1.5
      );
    }, stored.position);
    await player.press("Escape");
    assert.ok(await toggle.evaluate((el) => el === document.activeElement));
    await page
      .getByRole("button", { name: "Reading settings", exact: true })
      .click();
    const sound = page.getByRole("switch", { name: "Sound", exact: true });
    assert.equal(await sound.getAttribute("aria-checked"), "false");
    await sound.click();
    await sound.click();
    assert.equal(await audio.evaluate((el) => el.paused), false);
    await page.keyboard.press("Escape");
    console.log(
      "Play, pause, track selection, seek, volume, keyboard, Media Session and reload passed"
    );
    if (real) {
      await page.goto(new URL("/about#credits", origin).href);
      await page.getByRole("heading", { name: "Music", exact: true }).waitFor();
      await page.getByRole("link", { name: "Signal A", exact: true }).waitFor();
    }
    await page.close();

    for (const width of [1919, 1280, 390]) {
      const viewport = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 980 },
        reducedMotion: "reduce",
        ...(width === 390 ? { isMobile: true, hasTouch: true } : {}),
      });
      for (const path of ["/", "/operations/example-operation"]) {
        await viewport.goto(new URL(path, origin).href);
        await viewport
          .getByRole("button", { name: "Open music player" })
          .click();
        await viewport.locator(".lab-player[data-expanded='true']").waitFor();
        const collisionCheck = () =>
          viewport.waitForFunction(() => {
            const player = document.querySelector(".lab-player");
            function collides(selector) {
              const element = document.querySelector(selector);
              if (!element || getComputedStyle(element).visibility === "hidden")
                return false;
              const a = player.getBoundingClientRect();
              const b = element.getBoundingClientRect();
              return (
                a.left < b.right &&
                a.right > b.left &&
                a.top < b.bottom &&
                a.bottom > b.top
              );
            }
            return (
              !collides(".folio-footer") &&
              !collides("#scroll-ruler") &&
              !collides(".settings-panel")
            );
          });
        await collisionCheck();
        await viewport.evaluate(() =>
          scrollTo(0, document.documentElement.scrollHeight)
        );
        await collisionCheck();
        await viewport
          .getByRole("button", { name: "Reading settings", exact: true })
          .click();
        await viewport
          .getByRole("dialog", { name: "Reading settings", exact: true })
          .waitFor();
        if (width === 390)
          await viewport.locator(".lab-player").waitFor({ state: "hidden" });
        else await collisionCheck();
        await viewport.keyboard.press("Escape");
        await viewport
          .getByRole("button", { name: "Close music player" })
          .waitFor();
        assert.equal(
          await viewport.evaluate(() => document.documentElement.scrollWidth),
          width
        );
      }
      console.log(
        width + "px: no collision with the settings panel, ruler, or footer"
      );
      await viewport.close();
    }
  }
} finally {
  await browser.close();
}
