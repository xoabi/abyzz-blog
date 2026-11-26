import assert from "node:assert/strict";
import test from "node:test";

import { sfx } from "../lib/sfx.ts";

test("sound starts off and waits for activation even with a saved opt-in", async (t) => {
  assert.equal(sfx.isEnabled(), false);
  assert.doesNotThrow(() => sfx.play("confirm"));

  const activation = { hasBeenActive: false };
  const document = Object.assign(new EventTarget(), { hidden: false });
  const preference = new Map([["abyzz:sound", "on"]]);
  const played = [];
  const gain = { gain: { value: 0 }, connect() {} };
  let contextCount = 0;
  let finishResume;

  class TestAudioContext {
    state = "suspended";
    destination = {};
    constructor() {
      contextCount++;
    }
    createGain() {
      return gain;
    }
    resume() {
      return new Promise((resolve) => {
        finishResume = () => {
          this.state = "running";
          resolve();
        };
      });
    }
    createBuffer(_channels, length, rate) {
      return {
        duration: length / rate,
        copyToChannel(samples) {
          assert.ok(samples.some((sample) => sample !== 0));
          assert.ok(samples.every(Number.isFinite));
        },
      };
    }
    createBufferSource() {
      return {
        connect() {},
        disconnect() {},
        start() {
          played.push(this);
        },
        stop() {
          this.stopped = true;
        },
      };
    }
  }

  const window = Object.assign(new EventTarget(), {
    AudioContext: TestAudioContext,
    localStorage: {
      getItem: (key) => preference.get(key) ?? null,
      setItem: (key, value) => preference.set(key, value),
    },
  });

  let unsubscribe = () => {};
  t.after(() => unsubscribe());
  for (const [name, value] of Object.entries({
    window,
    document,
    navigator: { userActivation: activation },
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }

  assert.equal(sfx.isEnabled(), true);
  const states = [];
  unsubscribe = sfx.subscribe(() => states.push(sfx.isEnabled()));

  document.dispatchEvent(new Event("click"));
  sfx.play("confirm");
  assert.equal(contextCount, 0);

  activation.hasBeenActive = true;
  sfx.play("confirm");
  assert.equal(contextCount, 0, "sticky activation alone must not start audio");

  const gesture = new Event("pointerdown");
  Object.defineProperty(gesture, "isTrusted", { value: true });
  document.dispatchEvent(gesture);
  sfx.play("confirm");
  assert.equal(contextCount, 1);
  sfx.setEnabled(false);
  finishResume();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(played.length, 0, "a queued sound must be dropped on opt-out");

  sfx.setEnabled(true);
  assert.deepEqual(states, [false, true]);
  assert.equal(preference.get("abyzz:sound"), "on");
  assert.ok(gain.gain.value > 0 && gain.gain.value <= 0.25);

  const names = [
    "tick",
    "press",
    "confirm",
    "nixie",
    "dmail",
    "warble",
    "error",
    "chime",
  ];
  for (const name of names) {
    sfx.play(name);
    const duration = played.at(-1).buffer.duration;
    assert.ok(
      duration > 0 && duration <= (name === "chime" ? 0.45 : 0.25),
      name
    );
  }
  assert.equal(played.length, names.length);
  assert.equal(contextCount, 1);

  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  sfx.play("dmail");
  assert.equal(gain.gain.value, 0);
  assert.ok(played.every((source) => source.stopped));
  assert.equal(played.length, names.length);

  document.hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(
    played.length,
    names.length,
    "showing a tab must not replay a cue"
  );
});
