type FrameTicker = (callback: FrameRequestCallback) => VoidFunction;

const nativeTicker: FrameTicker = (callback) => {
  const frame = window.requestAnimationFrame(callback);
  return () => window.cancelAnimationFrame(frame);
};

let requestFrame = nativeTicker;

export function installFrameTicker(ticker: FrameTicker) {
  requestFrame = ticker;
  return () => {
    if (requestFrame === ticker) requestFrame = nativeTicker;
  };
}

export function scheduleFrame(callback: FrameRequestCallback) {
  return requestFrame(callback);
}

// Coalesce scroll and observer events into a single update on the shared ticker.
export function createFrameQueue(callback: () => void) {
  let cancelFrame: VoidFunction | undefined;

  function cancel() {
    cancelFrame?.();
    cancelFrame = undefined;
  }

  function tick() {
    cancelFrame = undefined;
    callback();
  }

  function schedule() {
    cancelFrame ??= scheduleFrame(tick);
  }

  return { schedule, cancel };
}
