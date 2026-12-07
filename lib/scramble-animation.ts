export function animateScramble(
  request: { target: string; start: string; duration: number },
  {
    onValue,
    liveTarget,
    onSettled,
    onDigitLock,
  }: {
    onValue: (value: string) => void;
    liveTarget: (() => string) | undefined;
    onSettled: (() => void) | undefined;
    onDigitLock: (() => void) | undefined;
  }
): VoidFunction {
  let digitCount = 0;
  const digits = Array.from(request.target, (digit, index) => {
    if (!/\d/.test(digit)) return { digit };
    const start = request.start[index] ?? digit;
    const candidates = "0123456789".replace(digit, "");
    let previous = start;
    const roll = Array.from({ length: 4 }, () => {
      const choices = candidates.replace(previous, "");
      previous = choices.charAt(Math.floor(Math.random() * choices.length));
      return previous;
    });
    return {
      digit,
      roll,
      offset: digitCount++,
      start,
      locked: false,
    };
  });
  const delay = Math.min(
    35,
    request.duration / (2 * Math.max(1, digitCount - 1))
  );
  const rollDuration = request.duration - delay * Math.max(0, digitCount - 1);
  let started: number | undefined;
  let last = request.start;

  function advance(time: number) {
    started ??= time;
    const elapsed = Math.min(request.duration, time - started);
    const destination = liveTarget?.() ?? request.target;
    const next = digits
      .map((cell, index) => {
        const { digit, roll, offset, start } = cell;
        if (!roll || offset === undefined) return digit;
        const age = elapsed - offset * delay;
        if (age < 0) return start;
        if (age >= rollDuration && !cell.locked) {
          cell.locked = true;
          onDigitLock?.();
        }
        return (
          roll[Math.floor((age / rollDuration) * roll.length)] ??
          destination.charAt(index)
        );
      })
      .join("");
    if (next !== last) {
      last = next;
      onValue(next);
    }
    if (elapsed < request.duration) frame = requestAnimationFrame(advance);
    else onSettled?.();
  }

  let frame = requestAnimationFrame(advance);
  return () => cancelAnimationFrame(frame);
}
