import { gsap } from "gsap";

// Coalesce scroll and observer events into a single update on the shared ticker.
export function createFrameQueue(callback: () => void) {
  let queued = false;

  function cancel() {
    if (!queued) return;
    gsap.ticker.remove(tick);
    queued = false;
  }

  function tick() {
    cancel();
    callback();
  }

  function schedule() {
    if (queued) return;
    queued = true;
    gsap.ticker.add(tick);
  }

  return { schedule, cancel };
}
