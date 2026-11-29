"use client";

import { SmoothScroll } from "@/components/layout/smooth-scroll";
import TargetCursor, {
  type PointerPosition,
} from "@/components/ui/target-cursor";
import { installFrameTicker } from "@/lib/gsap-frame";
import { gsap } from "gsap";
import { useEffect, type RefObject } from "react";

function scheduleOnGsap(callback: FrameRequestCallback) {
  const scheduledFrame = gsap.ticker.frame;
  let registering = true;
  function tick() {
    // GSAP can invoke a new listener inline or append it to the frame already running.
    if (registering || gsap.ticker.frame === scheduledFrame) return;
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
