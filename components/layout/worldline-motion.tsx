"use client";

import { useReducedMotion } from "@/lib/reduced-motion";
import { afterPaint } from "@/lib/after-paint";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

export function WorldlineContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previous = useRef(pathname);
  const content = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const readScroll = () => {
      scrolled.current = window.scrollY > 0;
    };
    readScroll();
    window.addEventListener("scroll", readScroll, { passive: true });
    return () => window.removeEventListener("scroll", readScroll);
  }, []);

  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    const resetScroll = !window.location.hash && scrolled.current;
    function resetPosition() {
      if (!resetScroll) return;
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      scrolled.current = false;
    }

    const element = content.current;
    if (
      !element ||
      reduced ||
      document.hidden ||
      !document.startViewTransition
    ) {
      resetPosition();
      return;
    }

    // Lay out the incoming route before capturing it. The update callback only
    // reveals the prepared layer, so it does not commit the page or read layout.
    element.dataset.worldlineEnter = "pending";
    let transition: ViewTransition | undefined;
    let active = true;
    const finish = () => {
      if (!active) return;
      active = false;
      delete element.dataset.worldlineEnter;
    };
    const cancel = afterPaint(() => {
      resetPosition();
      if (document.hidden) {
        finish();
        return;
      }
      transition = document.startViewTransition(() => {
        if (active) element.dataset.worldlineEnter = "active";
      });
      void transition.ready.catch(() => {});
      void transition.finished.then(finish, finish);
    });
    return () => {
      cancel();
      transition?.skipTransition();
      finish();
    };
  }, [pathname, reduced]);

  return (
    <div id="folio-scroll-content" className="folio-content" ref={content}>
      {children}
    </div>
  );
}
