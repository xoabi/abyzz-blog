"use client";

import { gsap } from "gsap";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { createPortal } from "react-dom";
import styles from "./target-cursor.module.css";

const mouseCapability =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const targetSelector =
  "a[href], button:not(:disabled), .cursor-target:not(:disabled)";
const nativeSelector =
  "input, select, textarea, [contenteditable]:not([contenteditable='false'])";
const cornerSize = 6;
const pointerRadius = 12;
const targetPadding = 3;

function subscribe(callback: () => void) {
  const media = window.matchMedia(mouseCapability);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function canUseReticle() {
  return (
    window.matchMedia(mouseCapability).matches && navigator.maxTouchPoints === 0
  );
}

export type PointerPosition = { x: number; y: number };

export default function TargetCursor({
  initialPointerRef,
}: {
  initialPointerRef: RefObject<PointerPosition | undefined>;
}) {
  const enabled = useSyncExternalStore(subscribe, canUseReticle, () => false);
  const pathname = usePathname();
  const overlayRef = useRef<HTMLDivElement>(null);
  const coordinatesRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!enabled || !overlayRef.current || !coordinatesRef.current) return;
    const overlay = overlayRef.current;
    const coordinates = coordinatesRef.current;

    const corners = [
      ...overlay.querySelectorAll<HTMLElement>("[data-reticle-corner]"),
    ];
    const cornerMoves = corners.map((corner) => ({
      x: gsap.quickTo(corner, "x", {
        duration: 0.12,
        ease: "power2.out",
        force3D: false,
      }),
      y: gsap.quickTo(corner, "y", {
        duration: 0.12,
        ease: "power2.out",
        force3D: false,
      }),
    }));
    const coordinateX = gsap.quickSetter(coordinates, "x", "px");
    const coordinateY = gsap.quickSetter(coordinates, "y", "px");

    let target: HTMLElement | null = null;
    let bounds: DOMRect | undefined;
    let hit: Element | null = null;
    let pointer = initialPointerRef.current;
    initialPointerRef.current = undefined;
    let dirtyBounds = false;
    let checkHit = pointer !== undefined;
    let visible = false;
    let queued = false;
    let viewportWidth = window.innerWidth;
    let viewportHeight = window.innerHeight;
    const lastPositions: [x: number, y: number][] = [];

    const measure = new ResizeObserver(() => {
      dirtyBounds = true;
      queueDraw();
    });

    function setTarget(next: HTMLElement | null) {
      if (target === next) return;
      target?.removeAttribute("data-reticle-locked");
      measure.disconnect();
      target = next;
      bounds = undefined;
      if (next) measure.observe(next);
    }

    function draw() {
      gsap.ticker.remove(draw);
      queued = false;
      if (!pointer) return;

      const { x, y } = pointer;
      if (checkHit || (hit && !hit.isConnected)) {
        checkHit = false;
        hit = document.elementFromPoint(x, y);
      }

      if (!hit || hit.closest(nativeSelector)) {
        setTarget(null);
        hideOverlay();
        return;
      }

      const next = hit.closest<HTMLElement>(targetSelector);
      const candidate = next?.closest('[aria-disabled="true"], [inert]')
        ? null
        : next;
      setTarget(candidate);
      if (target && (dirtyBounds || !bounds))
        bounds = target.getBoundingClientRect();
      dirtyBounds = false;
      if (target && !target.hasAttribute("data-reticle-locked")) {
        target.setAttribute("data-reticle-locked", "");
      }

      const left = bounds ? bounds.left - targetPadding : x - pointerRadius;
      const top = bounds ? bounds.top - targetPadding : y - pointerRadius;
      const right = bounds ? bounds.right + targetPadding : x + pointerRadius;
      const bottom = bounds ? bounds.bottom + targetPadding : y + pointerRadius;
      const positions = [
        [left, top],
        [right - cornerSize, top],
        [right - cornerSize, bottom - cornerSize],
        [left, bottom - cornerSize],
      ] as const;

      positions.forEach(([left, top], index) => {
        const px = Math.round(left);
        const py = Math.round(top);
        const move = cornerMoves[index]!;
        if (!visible) {
          gsap.set(corners[index]!, { x: px, y: py, force3D: false });
        } else {
          const previous = lastPositions[index];
          if (previous?.[0] !== px) move.x(px);
          if (previous?.[1] !== py) move.y(py);
        }
        lastPositions[index] = [px, py];
      });

      const text =
        "x " +
        (x / viewportWidth).toFixed(2) +
        " y " +
        (y / viewportHeight).toFixed(2);
      if (coordinates.textContent !== text) coordinates.textContent = text;
      coordinateX(
        Math.round(Math.max(2, Math.min(x + 14, viewportWidth - 90)))
      );
      coordinateY(Math.round(y < viewportHeight - 28 ? y + 14 : y - 26));

      if (!visible) {
        gsap.set(overlay, { opacity: 1 });
        visible = true;
      }
    }

    function queueDraw() {
      if (queued || !pointer) return;
      queued = true;
      gsap.ticker.add(draw);
    }

    function hideOverlay() {
      if (!visible) return;
      gsap.set(overlay, { opacity: 0 });
      visible = false;
      for (const move of cornerMoves) {
        move.x.tween.pause();
        move.y.tween.pause();
      }
    }

    function hide() {
      pointer = undefined;
      hit = null;
      setTarget(null);
      gsap.ticker.remove(draw);
      queued = false;
      hideOverlay();
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") {
        hide();
        return;
      }

      pointer = { x: event.clientX, y: event.clientY };
      hit = event.target instanceof Element ? event.target : null;
      queueDraw();
    }

    function remeasure() {
      checkHit = true;
      dirtyBounds = true;
      queueDraw();
    }

    function resize() {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      remeasure();
    }

    function leave(event: PointerEvent) {
      if (!event.relatedTarget) hide();
    }

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerout", leave);
    window.addEventListener("pointercancel", hide);
    window.addEventListener("blur", hide);
    window.addEventListener("keydown", hide);
    window.addEventListener("scroll", remeasure, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", resize);
    window.addEventListener("transitionend", remeasure);
    queueDraw();

    return () => {
      hide();
      measure.disconnect();
      for (const move of cornerMoves) {
        move.x.tween.kill();
        move.y.tween.kill();
      }
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerout", leave);
      window.removeEventListener("pointercancel", hide);
      window.removeEventListener("blur", hide);
      window.removeEventListener("keydown", hide);
      window.removeEventListener("scroll", remeasure, true);
      window.removeEventListener("resize", resize);
      window.removeEventListener("transitionend", remeasure);
    };
  }, [enabled, pathname, initialPointerRef]);

  if (!enabled) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className={styles.reticle}
      data-target-reticle
      aria-hidden="true"
    >
      <span className={styles.corner} data-reticle-corner="top-left" />
      <span className={styles.corner} data-reticle-corner="top-right" />
      <span className={styles.corner} data-reticle-corner="bottom-right" />
      <span className={styles.corner} data-reticle-corner="bottom-left" />
      <span ref={coordinatesRef} className={styles.coordinates} />
    </div>,
    document.body
  );
}
