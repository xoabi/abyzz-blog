"use client";

import { SmoothScroll } from "@/components/layout/smooth-scroll";
import TargetCursor, {
  type PointerPosition,
} from "@/components/ui/target-cursor";
import { installFrameTicker } from "@/lib/gsap-frame";
import { gsap } from "gsap";
import { useEffect, type RefObject } from "react";

function scheduleOnGsap(callback: FrameRequestCallback) {
  let registering = true;
  function tick() {
    // Waking a sleeping GSAP ticker can invoke its listeners inline.
    if (registering) return;
    gsap.ticker.remove(tick);
    callback(performance.now());
  }

  gsap.ticker.add(tick);
  registering = false;
  return () => gsap.ticker.remove(tick);
}

export function DesktopMotion({
  initialPointer,
}: {
  initialPointer: RefObject<PointerPosition | undefined>;
}) {
  useEffect(() => installFrameTicker(scheduleOnGsap), []);

  return (
    <>
      <TargetCursor initialPointerRef={initialPointer} />
      <SmoothScroll />
    </>
  );
}
