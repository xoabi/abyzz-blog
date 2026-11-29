"use client";

import { sfx } from "@/lib/sfx";
import { sitePages } from "@/lib/site-pages";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";

const SIGN_OFF_SEQUENCE = "kongroo";
let greeted = false;

export function Footer(): ReactNode {
  const signOff = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!greeted) {
      console.log("Lab Notes online. El Psy Kongroo.");
      greeted = true;
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let recentKeys = "";
    let flicker: Animation | undefined;

    function stopFlicker() {
      flicker?.cancel();
    }

    function listen(event: KeyboardEvent) {
      const editing = event.composedPath().some(
        (target) =>
          target instanceof HTMLElement &&
          (target.isContentEditable ||
            target.matches("input, textarea, select, [role='textbox']"))
      );
      if (
        editing ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        recentKeys = "";
        return;
      }
      if (event.repeat || event.key === "Shift") return;
      if (event.key.length !== 1) {
        recentKeys = "";
        return;
      }
      recentKeys = (recentKeys + event.key.toLowerCase()).slice(
        -SIGN_OFF_SEQUENCE.length
      );
      if (recentKeys !== SIGN_OFF_SEQUENCE) return;

      recentKeys = "";
      sfx.play("chime");
      if (preference.matches) return;
      stopFlicker();
      flicker = signOff.current?.animate?.(
        [{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }],
        { duration: 120, easing: "steps(3, jump-end)" },
      );
    }

    window.addEventListener("keydown", listen);
    preference.addEventListener("change", stopFlicker);
    return () => {
      window.removeEventListener("keydown", listen);
      preference.removeEventListener("change", stopFlicker);
      stopFlicker();
    };
  }, []);

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span id="footer-sign-off" ref={signOff}>
          El Psy Kongroo
        </span>
        <div className="footer-links">
          <Link
            href={sitePages.profile.href}
            prefetch={false}
            className="text-link"
          >
            {sitePages.profile.label}
          </Link>
          <Link href="/about#credits" prefetch={false} className="text-link">
            Credits
          </Link>
        </div>
      </div>
    </footer>
  );
}
