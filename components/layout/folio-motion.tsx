"use client";

import { useEffect } from "react";
import { afterPaint } from "@/lib/after-paint";
import { useReadingSettings } from "./reading-preferences";

const key = "abyzz:boot-seen";

export function FolioMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const listeners = new AbortController();
    const signal = listeners.signal;
    let timer: number | undefined;
    const stop = () => {
      cancelStart();
      window.clearTimeout(timer);
      delete root.dataset.folioBoot;
      listeners.abort();
    };
    const cancelStart = afterPaint(() => {
      try {
        if (sessionStorage.getItem(key)) return stop();
        sessionStorage.setItem(key, "1");
      } catch {
        return stop();
      }
      if (
        root.dataset.readingMotion === "reduce" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return stop();
      root.dataset.folioBoot = "on";
      timer = window.setTimeout(stop, 900);
    });
    window.addEventListener("keydown", stop, { capture: true, signal });
    window.addEventListener("click", stop, { capture: true, signal });
    return stop;
  }, []);

  const { reduced } = useReadingSettings();
  useEffect(() => {
    if (reduced) delete document.documentElement.dataset.folioBoot;
  }, [reduced]);
  return null;
}
