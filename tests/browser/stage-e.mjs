import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PHASE12_URL || "http://localhost:3000";
const demo = process.env.PHASE12_DEMO === "1";
const empty = process.env.PHASE12_EMPTY_MUSIC === "1";
const browser = await chromium.launch({
  channel: process.env.PHASE12_BROWSER || undefined,
});
const labels = demo
  ? ["Signal A", "Signal B", "Signal C"]
  : ["I WISH", "Distant Strangers", "Hacking to the Gate"];
const sizes = [
  [50, 3838, 1900],
  [67, 2864, 1418],
  [80, 2399, 1188],
  [90, 2132, 1056],
  [100, 1919, 950],
  [110, 1745, 864],
  [125, 1535, 760],
  [150, 1279, 633],
  [200, 960, 475],
  [300, 640, 317],
  [400, 480, 238],
];

function installStub() {
  const stub = (window.embedStub = {
    blocked: [],
    instances: 0,
    calls: [],
    video: "",
    time: 0,
    playing: false,
    state: -1,
  });
  window.YT = {
    Player: class {
      constructor(frame, { events }) {
        this.events = events;
        stub.emit = (data, notify = true) => {
          stub.state = data;
          stub.playing = data === 1;
          if (notify) events.onStateChange({ data, target: this });
        };
        this.frame = frame;
        stub.instances++;
        stub.video = new URL(frame.src).pathname.split("/").at(-1);
        if (window.failBeforeReady && stub.instances === 1) {
          queueMicrotask(() => events.onError({ target: this, data: 150 }));
        } else queueMicrotask(() => events.onReady({ target: this }));
      }
      loadVideoById({ videoId, startSeconds }) {
        stub.video = videoId;
        stub.time = startSeconds;
        stub.calls.push(["load", videoId, startSeconds]);
        if (stub.blocked.includes(videoId)) {
          queueMicrotask(() =>
            this.events.onError({ target: this, data: 150 })
          );
        } else this.playVideo();
      }
      cueVideoById({ videoId, startSeconds }) {
        stub.video = videoId;
        stub.time = startSeconds;
        stub.calls.push(["cue", videoId, startSeconds]);
        if (stub.blocked.includes(videoId)) {
          queueMicrotask(() =>
            this.events.onError({ target: this, data: 150 })
          );
        } else stub.emit(5);
      }
      playVideo() {
        stub.calls.push(["play"]);
        if (window.blockFirstPlayerStart) {
          window.blockFirstPlayerStart = false;
          queueMicrotask(() => this.events.onAutoplayBlocked());
          return;
        }
        stub.emit(1, false);
        queueMicrotask(() =>
          this.events.onStateChange({ data: 1, target: this })
        );
      }
      pauseVideo() {
        if (stub.state !== 1 && stub.state !== 3) return;
        stub.emit(2, false);
        stub.calls.push(["pause"]);
        queueMicrotask(() =>
          this.events.onStateChange({ data: 2, target: this })
        );
      }
      seekTo(time) {
        stub.time = time;
        stub.calls.push(["seek", time]);
      }
      setVolume(volume) {
        stub.calls.push(["volume", volume]);
      }
      mute() {
        stub.calls.push(["mute"]);
      }
      unMute() {
        stub.calls.push(["unmute"]);
      }
      getCurrentTime() {
        return stub.time;
      }
      getDuration() {
        return 180;
      }
      getPlayerState() {
        return stub.state;
      }
      getVideoData() {
        return { video_id: stub.video };
      }
      destroy() {
        this.frame.remove();
      }
    },
  };
  window.onYouTubeIframeAPIReady();
}

async function prepare(page) {
  const requests = [];
  const errors = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (/youtube(?:-nocookie)?\.com$/.test(url.hostname)) requests.push(url);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type()))
      errors.push(message.text());
  });
  await page.route("https://www.youtube.com/iframe_api", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "(" + installStub.toString() + ")()",
    })
  );
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Embed fixture</title>",
    })
  );
  await page.addInitScript(() => {
    window.playerAnimations = [];
    for (const event of ["animationstart", "animationend"])
      document.addEventListener(event, (detail) => {
        if (detail.animationName.startsWith("player-"))
          window.playerAnimations.push(detail.animationName + "/" + event);
      });
    if (!navigator.mediaSession) return;
    const register = navigator.mediaSession.setActionHandler.bind(
      navigator.mediaSession
    );
    window.playerActions = {};
    navigator.mediaSession.setActionHandler = (action, handler) => {
      register(action, handler);
      window.playerActions[action] = handler;
    };
  });
  return { requests, errors };
}

function controls(page) {
  const panel = page.locator(".lab-player-panel");
  const button = (name) => panel.getByRole("button", { name, exact: true });
  const key = page.getByRole("button", { name: "Open music player" });
  return {
    panel,
    key,
    button,
    list: panel.getByRole("button", { name: /^Tracks/ }),
    slider: (name) => panel.getByRole("slider", { name }),
    async open() {
      await key.click();
      await page.waitForFunction(() =>
        document
          .querySelector(".lab-player-panel")
          ?.getAnimations()
          .every((animation) => animation.playState === "finished")
      );
    },
    closed: () => panel.waitFor({ state: "detached" }),
    title: (name) =>
      page.waitForFunction(
        (label) =>
          document.querySelector(".lab-player-credit strong")?.textContent ===
          label,
        name
      ),
    playing: (playing) =>
      page.waitForFunction(
        (value) =>
          document.querySelector(".lab-player")?.dataset.playing ===
          String(value),
        playing
      ),
  };
}

async function awaitValue(page, expression) {
  await page.waitForFunction(expression);
}

async function assertHiddenEmbed(page) {
  assert.deepEqual(
    await page.locator(".lab-player-embed iframe").evaluate((frame) => {
      const box = frame.getBoundingClientRect();
      return {
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        intersects:
          box.right > 0 &&
          box.left < innerWidth &&
          box.bottom > 0 &&
          box.top < innerHeight,
        visibility: getComputedStyle(frame).visibility,
        pointerEvents: getComputedStyle(frame).pointerEvents,
        tabIndex: frame.tabIndex,
        hiddenFromAccessibility: frame.getAttribute("aria-hidden"),
      };
    }),
    {
      x: -10000,
      y: 0,
      width: 200,
      height: 200,
      intersects: false,
      visibility: "visible",
      pointerEvents: "none",
      tabIndex: -1,
      hiddenFromAccessibility: "true",
    }
  );
  assert.equal(
    await page.getByTitle("YouTube video", { exact: true }).count(),
    0
  );
  assert.equal(
    await page.getByText("YouTube video", { exact: true }).count(),
    0
  );
}

async function testInteractions() {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 980 },
  });
  const { requests, errors } = await prepare(page);
  const player = controls(page);
  const { key, panel, button, list, slider, title, playing, closed, open } =
    player;
  const settingsKey = page.getByRole("button", {
    name: "Reading settings",
    exact: true,
  });
  const settings = page.getByRole("dialog", { name: "Reading settings" });
  const frame = page.locator(".lab-player-embed iframe");
  const engineSource = "youtube-nocookie.com/embed/";
  const production = process.env.PHASE12_PRODUCTION && !demo && !empty;
  const scripts = [];
  if (production)
    page.on("response", (response) => {
      if (
        response.request().resourceType() === "script" &&
        response.url().startsWith(new URL("/_next/", origin).href)
      )
        scripts.push(response.text());
    });
  await page.goto(origin);
  if (empty) {
    assert.equal(await key.count(), 0);
    assert.equal(requests.length, 0);
    await page.close();
    return;
  }
  await key.waitFor();
  assert.deepEqual(await key.boundingBox(), {
    x: 16,
    y: 902,
    width: 56,
    height: 56,
  });
  assert.equal(requests.length, 0);
  if (production)
    assert.ok(
      (await Promise.all(scripts)).every(
        (script) => !script.includes(engineSource)
      )
    );
  const engineChunk =
    production &&
    page.waitForResponse(
      async (response) =>
        response.request().resourceType() === "script" &&
        response.url().startsWith(new URL("/_next/", origin).href) &&
        (await response.text()).includes(engineSource)
    );
  await key.press("Enter");
  await title(labels[0]);
  if (engineChunk) {
    const response = await engineChunk;
    console.log(
      "Playback chunk requested after Open:",
      new URL(response.url()).pathname
    );
  }
  assert.equal(await button("Alpha").getAttribute("aria-pressed"), "true");
  assert.equal(await list.getAttribute("aria-expanded"), "false");
  await button("Beta").click();
  await title(labels[2]);
  await button("Alpha").click();
  await button("Next").press("Space");
  await title(labels[1]);
  await button("Previous").press("Enter");
  await title(labels[0]);
  assert.equal(requests.length, 0, "No YouTube requests before pressing Play");
  assert.equal(await frame.count(), 0);

  await button("Play").press("Space");
  await playing(true);
  if (!demo) {
    await assertHiddenEmbed(page);
    assert.equal(await frame.count(), 1);
    const src = new URL(await frame.getAttribute("src"));
    assert.equal(src.host, "www.youtube-nocookie.com");
    assert.equal(src.searchParams.get("enablejsapi"), "1");
    assert.equal(src.searchParams.get("controls"), "0");
    assert.equal(src.searchParams.get("disablekb"), "1");
    assert.equal(src.searchParams.get("origin"), new URL(origin).origin);
    assert.equal(
      await frame.getAttribute("referrerpolicy"),
      "strict-origin-when-cross-origin"
    );
    assert.equal(requests.length, 2);
  }
  await page.waitForFunction(
    (label) => navigator.mediaSession.metadata?.title === label,
    labels[0]
  );
  await page.locator("h1").click({ position: { x: 24, y: 24 } });
  await closed();
  await playing(true);
  assert.ok(await key.evaluate((el) => el === document.activeElement));
  assert.equal(
    await key
      .locator("i")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
    "lab-level"
  );

  await open();
  await button("Beta").click();
  await title(labels[2]);
  await playing(true);
  await page.evaluate(() => window.playerActions.pause({ action: "pause" }));
  await playing(false);
  await slider("Seek").press("Home");
  await slider("Seek").press("ArrowRight");
  assert.ok(Number(await slider("Seek").inputValue()) > 0);
  await page.evaluate(() =>
    window.playerActions.seekto({ action: "seekto", seekTime: 2 })
  );
  await awaitValue(
    page,
    () => Number(document.querySelector('input[aria-label="Seek"]').value) === 2
  );

  await button("Alpha").click();
  await title(labels[0]);
  await playing(false);
  await button("Next").click();
  await title(labels[1]);
  await button("Play").click();
  await playing(true);
  await button("Pause").click();
  await playing(false);
  await page.evaluate(() =>
    window.playerActions.seekto({ action: "seekto", seekTime: 4 })
  );
  await slider("Volume").press("ArrowLeft");
  assert.equal(Number(await slider("Volume").inputValue()), 0.6);
  await button("Mute").click();
  assert.equal(Number(await slider("Volume").inputValue()), 0);
  await button("Unmute").click();
  if (!demo) {
    assert.ok(
      await page.evaluate(() =>
        window.embedStub.calls.some(
          ([op, value]) => op === "volume" && value === 60
        )
      )
    );
    assert.ok(
      await page.evaluate(() =>
        window.embedStub.calls.some(([op]) => op === "mute")
      )
    );
  }

  await settingsKey.click();
  await settings.waitFor();
  await closed();
  await settings.getByRole("button", { name: "Beta red" }).click();
  await awaitValue(
    page,
    () => document.documentElement.dataset.field === "Beta"
  );
  await open();
  await settings.waitFor({ state: "detached" });
  assert.equal(await button("Alpha").getAttribute("aria-pressed"), "true");
  await button("Beta").click();
  await title(labels[2]);
  await button("Alpha").click();
  await title(labels[1]);
  assert.equal(
    await page.evaluate(() => document.documentElement.dataset.field),
    "Beta"
  );
  await list.click();
  const queue = panel.getByRole("list", { name: "Alpha track list" });
  assert.equal(await queue.getByRole("link").count(), 0);
  assert.doesNotMatch(await panel.innerText(), /YouTube/i);
  await page.keyboard.press("Escape");
  await page
    .locator('.lab-player-panel[data-closing="true"]')
    .waitFor({ state: "attached" });
  await closed();
  const animations = await page.evaluate(() => window.playerAnimations);
  for (const name of ["player-open", "player-close"])
    for (const event of ["animationstart", "animationend"])
      assert.ok(animations.includes(name + "/" + event));

  await open();
  await button("Play").click();
  await playing(true);
  await page
    .locator(".folio-nav")
    .getByRole("link", { name: /Lab Notes/ })
    .press("Enter");
  await page.waitForURL("**/archive");
  await closed();
  await playing(true);
  if (!demo)
    assert.equal(await page.evaluate(() => window.embedStub.instances), 1);
  await open();
  await button("Pause").click();
  await button("Beta").click();
  await title(labels[2]);
  requests.length = 0;
  await page.reload();
  await open();
  await title(labels[1]);
  assert.equal(await button("Alpha").getAttribute("aria-pressed"), "true");
  assert.equal(await list.getAttribute("aria-expanded"), "true");
  await playing(false);
  assert.equal(requests.length, 0);
  await button("Play").click();
  await playing(true);
  await awaitValue(
    page,
    () =>
      Number(document.querySelector('input[aria-label="Seek"]').value) >= 3.9
  );
  await button("Pause").click();
  await button("Beta").click();
  await button("Play").click();
  await playing(true);
  await awaitValue(
    page,
    () =>
      Number(document.querySelector('input[aria-label="Seek"]').value) >= 1.9
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Escape");
  await closed();
  assert.equal(
    await key
      .locator("i")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
    "none"
  );
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Player gestures, Media Session, memory, overlays, track requests, and route persistence passed"
  );
}

async function testUnavailable() {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 980 },
  });
  const { errors } = await prepare(page);
  await page.addInitScript(() => {
    window.failBeforeReady = true;
  });
  const player = controls(page);
  await page.goto(origin);
  await player.open();
  await player.list.click();
  await player.button("Play").click();
  await player.title(labels[1]);
  await player.playing(true);
  assert.equal(
    await player.panel.getByText("Unavailable", { exact: true }).count(),
    1
  );
  assert.equal(
    await player.panel
      .getByRole("button", { name: "I WISH", exact: true })
      .isDisabled(),
    true
  );
  const blockedAt = await page.evaluate(() => {
    window.embedStub.blocked = ["9OV_bepBzgY", "jBhuR8olI_Q", "sPLqsLsooJY"];
    return window.embedStub.calls.length;
  });
  await player.button("Next").click();
  await player.panel
    .getByRole("status")
    .getByText("No tracks in this field are available.")
    .waitFor();
  const attempts = await page.evaluate(
    (start) =>
      window.embedStub.calls
        .slice(start)
        .filter(([call]) => call === "load" || call === "cue")
        .map(([, id]) => id),
    blockedAt
  );
  assert.equal(new Set(attempts).size, attempts.length);
  assert.equal(await player.button("Play").isDisabled(), true);
  await player.button("Beta").click();
  await player.title(labels[2]);
  await player.button("Play").click();
  await player.playing(true);
  assert.equal(await page.locator(".lab-player-embed iframe").count(), 1);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Early iframe error, skipped tracks, and unavailable field recovery passed"
  );
}

function installTestVisibility() {
  let hidden = false;
  Object.defineProperty(document, "hidden", { get: () => hidden });
  window.setTestVisibility = (value, event = "visibilitychange") => {
    hidden = value;
    (event === "focus" ? window : document).dispatchEvent(new Event(event));
  };
}

async function testQueueEnd() {
  const page = await browser.newPage();
  const { errors } = await prepare(page);
  await page.addInitScript(installTestVisibility);
  const player = controls(page);
  const visibility = (hidden) =>
    page.evaluate((hidden) => window.setTestVisibility(hidden), hidden);
  const state = (data, notify = true) =>
    page.evaluate(
      ([data, notify]) => window.embedStub.emit(data, notify),
      [data, notify]
    );
  await page.goto(origin);
  await player.open();
  await player.button("Play").click();
  await player.playing(true);
  const frame = await page
    .locator(".lab-player-embed iframe")
    .getAttribute("src");
  assert.equal(new URL(frame).searchParams.has("loop"), false);
  assert.equal(new URL(frame).searchParams.has("playlist"), false);
  for (const title of ["Distant Strangers", "BLEED", "JANE DOE", "I WISH"]) {
    await state(0);
    await player.title(title);
    await player.playing(true);
  }
  assert.deepEqual(
    await page.evaluate(() =>
      window.embedStub.calls
        .filter(([call]) => call === "load")
        .map(([, id]) => id)
    ),
    ["keG9jjsyZFs", "9OV_bepBzgY", "jBhuR8olI_Q", "sPLqsLsooJY", "keG9jjsyZFs"]
  );
  assert.equal(
    await page.evaluate(() =>
      window.embedStub.calls.some(([call]) => call === "seek")
    ),
    false
  );

  await visibility(true);
  await player.playing(false);
  assert.equal(await page.evaluate(() => window.embedStub.playing), false);
  const before = await page.evaluate(
    () => window.embedStub.calls.filter(([call]) => call === "play").length
  );
  await state(0);
  await player.title("Distant Strangers");
  await page.waitForFunction(() =>
    window.embedStub.calls.some(
      ([call, id]) => call === "cue" && id === "9OV_bepBzgY"
    )
  );
  await state(3);
  await state(1);
  assert.equal(await page.evaluate(() => window.embedStub.playing), false);
  await state(1, false);
  await page.waitForFunction(() => !window.embedStub.playing, undefined, {
    timeout: 4000,
  });
  assert.equal(
    await page.evaluate(
      () => window.embedStub.calls.filter(([call]) => call === "play").length
    ),
    before
  );
  await visibility(false);
  await player.playing(true);
  await player.title("Distant Strangers");

  await visibility(true);
  await player.button("Next").click();
  await player.title("BLEED");
  await player.button("Previous").click();
  await player.title("Distant Strangers");
  await player.button("Beta").click();
  await player.title("Hacking to the Gate");
  assert.equal(await page.evaluate(() => window.embedStub.playing), false);
  await visibility(false);
  await player.playing(true);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Track end, wrap, hidden cue, safety pause, and hidden transport passed"
  );
}

async function testVisibility() {
  const page = await browser.newPage({ viewport: { width: 480, height: 238 } });
  const { requests, errors } = await prepare(page);
  await page.addInitScript(installTestVisibility);
  await page.addInitScript((demo) => {
    window.blockFirstPlayerStart = !demo;
  }, demo);
  const { playing, open, button, panel, key, closed, slider } = controls(page);
  const visibility = (hidden, event) =>
    page.evaluate(
      ([hidden, event]) => window.setTestVisibility(hidden, event),
      [hidden, event]
    );
  await page.goto(origin);
  await open();
  await visibility(true);
  await visibility(false);
  assert.equal(requests.length, 0, "Returning to a fresh tab must stay silent");

  await button("Play").click();
  if (!demo) {
    await page.waitForFunction(() =>
      window.embedStub?.calls.some(([call]) => call === "play")
    );
    await button("Play").waitFor();
    await playing(false);
    assert.equal(await panel.getByRole("status").count(), 0);
    await button("Play").click();
  }
  await playing(true);
  if (!demo) await assertHiddenEmbed(page);
  await slider("Seek").press("ArrowRight");
  await visibility(true);
  await playing(false);
  await visibility(true);
  await visibility(false);
  await playing(true);
  assert.ok(Number(await slider("Seek").inputValue()) > 0);

  await button("Pause").click();
  await playing(false);
  await visibility(true);
  await visibility(false, "focus");
  await button("Play").waitFor();
  await playing(false);
  if (!demo)
    assert.equal(await page.evaluate(() => window.embedStub.playing), false);

  await button("Play").click();
  await playing(true);
  await visibility(true);
  await playing(false);
  await page
    .locator(".folio-nav")
    .getByRole("link", { name: /Lab Notes/ })
    .press("Enter");
  await page.waitForURL("**/archive");
  await closed();
  await visibility(false, "focus");
  await playing(true);
  await key.waitFor();
  if (!demo) {
    await assertHiddenEmbed(page);
    assert.equal(await page.evaluate(() => window.embedStub.instances), 1);
  }

  await visibility(true);
  await playing(false);
  await page.evaluate(() => window.playerActions.stop({ action: "stop" }));
  await visibility(false);
  await open();
  await button("Play").waitFor();
  await playing(false);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Hidden tab, focus return, manual pause, hardware stop, and route resume passed"
  );
}

async function testDemoEnd() {
  const page = await browser.newPage();
  await prepare(page);
  await page.addInitScript(installTestVisibility);
  await page.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor() {
        super();
        window.testAudio = this;
      }
    };
  });
  const player = controls(page);
  await page.goto(origin);
  await player.open();
  await player.button("Play").click();
  await player.playing(true);
  await page.evaluate(() => {
    window.testAudio.currentTime = window.testAudio.duration;
  });
  await player.title("Signal B");
  await player.playing(true);
  await page.evaluate(() => {
    window.testAudio.currentTime = window.testAudio.duration;
  });
  await player.title("Signal A");
  await player.playing(true);
  await page.close();
  console.log("Demo tracks advance and wrap on the audio ended event");
}

function checkLayout(page) {
  return page.waitForFunction(
    () => {
      const root = document.querySelector(".lab-player");
      const display = (element) =>
        element && element.checkVisibility({ visibilityProperty: true });
      const rect = root.getBoundingClientRect();
      function clear(selector) {
        const element = document.querySelector(selector);
        if (!display(element)) return true;
        const b = element.getBoundingClientRect();
        return (
          rect.right <= b.left + 1 ||
          rect.left >= b.right - 1 ||
          rect.bottom <= b.top + 1 ||
          rect.top >= b.bottom - 1
        );
      }
      const panel = root.querySelector(".lab-player-panel");
      const pinned =
        rect.left === 16 &&
        rect.top >= 0 &&
        rect.bottom <= innerHeight &&
        [
          ".folio-footer",
          ".folio-head",
          "#scroll-ruler",
          ".settings-panel",
        ].every(clear) &&
        document.documentElement.scrollWidth <= innerWidth;
      if (!pinned || !panel) return pinned;
      const rows = [
        ".lab-player-fields",
        ".lab-player-field-caption",
        ".lab-player-title",
        ".lab-player-transport",
        ".lab-player-seek",
        ".lab-player-volume",
        ".lab-player-tracks",
        ".lab-player-queue",
      ]
        .map((selector) =>
          panel.querySelector(selector)?.getBoundingClientRect()
        )
        .filter(Boolean);
      const keys = [...panel.querySelectorAll(".lab-player-fields button")].map(
        (button) => button.getBoundingClientRect()
      );
      const trackNumbers = [
        ...panel.querySelectorAll(".lab-player-queue .index-number"),
      ];
      return (
        Math.abs(rect.width - Math.min(372, innerWidth - 32)) <= 1 &&
        rect.height <= Math.min(560, innerHeight - 140) + 1 &&
        panel.scrollWidth <= panel.clientWidth + 1 &&
        keys.every((key) => Math.abs(key.top - keys[0].top) <= 1) &&
        keys[2].right === rows[0].right &&
        rows.every(
          (row, index) => !index || row.top >= rows[index - 1].bottom - 1
        ) &&
        trackNumbers.every(
          (number) => getComputedStyle(number).whiteSpace === "nowrap"
        )
      );
    },
    undefined,
    { timeout: 4000 }
  );
}

async function testZoom() {
  for (const [zoom, width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height } });
    const { requests, errors } = await prepare(page);
    const { key, open, button, list, title, playing, closed } = controls(page);
    await page.goto(origin);
    await key.waitFor();
    assert.equal((await key.boundingBox()).width, 56);
    await checkLayout(page);
    await open();
    await checkLayout(page);
    await button("Beta").click();
    await title(labels[2]);
    await checkLayout(page);
    await list.click();
    await checkLayout(page);
    assert.equal(requests.length, 0);
    if ([50, 100, 200].includes(zoom)) {
      await button("Play").click();
      await playing(true);
      await button("Close music player").click();
      await closed();
      await page.evaluate(() =>
        window.playerActions.pause({ action: "pause" })
      );
      await playing(false);
    }
    const operation = process.env.PHASE12_PUBLISHED_FIXTURE
      ? "/operations/example-operation"
      : "/operations";
    await page.goto(new URL(operation, origin).href);
    await open();
    await checkLayout(page);
    await page.evaluate(() =>
      scrollTo(0, document.documentElement.scrollHeight)
    );
    await checkLayout(page);
    await page
      .getByRole("button", { name: "Reading settings", exact: true })
      .click();
    await closed();
    await page.locator(".settings-panel").waitFor();
    await checkLayout(page);
    await open();
    await page.locator(".settings-panel").waitFor({ state: "detached" });
    await checkLayout(page);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      zoom + "%: player layout, footer, masthead, ruler, and settings passed"
    );
  }
}

try {
  await testInteractions();
  if (!empty) await testVisibility();
  if (demo) await testDemoEnd();
  if (!demo && !empty) {
    await testUnavailable();
    await testQueueEnd();
    await testZoom();
  }
} finally {
  await browser.close();
}
