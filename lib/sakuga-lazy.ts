export function withSakuga(
  useEffects: (effects: typeof import("./sakuga")) => void | Promise<boolean>
): void {
  if (
    typeof window === "undefined" ||
    document.hidden ||
    document.documentElement.dataset.readingMotion === "reduce" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  void import("./sakuga")
    .then(async (effects) => {
      await useEffects(effects);
    })
    .catch(() => {
      // An unavailable enhancement leaves the native control in place.
    });
}
