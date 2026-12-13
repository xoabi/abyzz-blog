import { useLayoutEffect, type RefObject } from "react";

export function usePlayerPlacement(
  root: RefObject<HTMLElement | null>,
  enabled = true,
  expanded = false
) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const player = root.current;
    const footer = document.querySelector(".folio-footer");
    if (!player || !footer) return;
    const page = document.documentElement;
    let frame = 0;
    function align() {
      frame = 0;
      const rect = footer!.getBoundingClientRect();
      const floor = window.innerHeight - 22;
      const panel = player!.querySelector(".lab-player-panel");
      const height = panel
        ? Math.min(panel.scrollHeight, Math.max(48, innerHeight - 140), 560)
        : player!.offsetHeight;
      const baseline = floor - height;
      const overlap =
        rect.left < player!.offsetLeft + player!.offsetWidth &&
        rect.right > player!.offsetLeft &&
        rect.top < floor + 8 &&
        rect.bottom > baseline - 8;
      const lower = rect.bottom + 8 - baseline;
      const lift = overlap
        ? lower <= 16
          ? -lower
          : Math.max(0, floor - rect.top + 8)
        : 0;
      page.style.setProperty("--player-lift", lift + "px");
    }
    function queueAlignment() {
      if (!frame) frame = requestAnimationFrame(align);
    }
    const observer = new ResizeObserver(queueAlignment);
    observer.observe(player);
    observer.observe(footer);
    observer.observe(document.body);
    align();
    window.addEventListener("scroll", queueAlignment, { passive: true });
    window.addEventListener("resize", queueAlignment);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      page.style.removeProperty("--player-lift");
      window.removeEventListener("scroll", queueAlignment);
      window.removeEventListener("resize", queueAlignment);
    };
  }, [root, enabled, expanded]);
}
