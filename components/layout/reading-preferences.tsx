"use client";

import { useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import { ReducedMotionProvider } from "@/lib/reduced-motion";
import {
  READING_DEFAULTS,
  READING_SETTINGS_KEY,
  parseReadingSettings,
  type ReadingSettings,
} from "@/lib/reading-settings";
import { sfx } from "@/lib/sfx";

let cachedRaw: string | null | undefined;
let cachedSettings = READING_DEFAULTS;
const subscribers = new Set<() => void>();
const measure = { Narrow: "54ch", Standard: "66ch", Wide: "80ch" };

function readSettings() {
  try {
    const raw = localStorage.getItem(READING_SETTINGS_KEY);
    if (raw !== cachedRaw) {
      const legacySound = localStorage.getItem("abyzz:sound") === "on";
      const defaults = legacySound
        ? { ...READING_DEFAULTS, sound: true }
        : READING_DEFAULTS;
      cachedSettings = raw ? parseReadingSettings(raw, defaults) : defaults;
      cachedRaw = raw;
    }
  } catch {
    // The in-memory settings remain usable when storage is blocked.
  }
  return cachedSettings;
}

function subscribe(listener: () => void) {
  subscribers.add(listener);
  function sync(event: StorageEvent) {
    if (event.key === READING_SETTINGS_KEY || event.key === null) listener();
  }
  window.addEventListener("storage", sync);
  return () => {
    subscribers.delete(listener);
    window.removeEventListener("storage", sync);
  };
}

export function useReadingSettings() {
  return useSyncExternalStore(subscribe, readSettings, () => READING_DEFAULTS);
}

export function updateReadingSettings(settings: ReadingSettings) {
  const raw = JSON.stringify(settings);
  cachedSettings = settings;
  cachedRaw = raw;
  try {
    localStorage.setItem(READING_SETTINGS_KEY, raw);
  } catch {
    // Settings still apply in this tab.
  }
  if (sfx.isEnabled() !== settings.sound) sfx.setEnabled(settings.sound);
  subscribers.forEach((listener) => listener());
}

export function ReadingPreferences({ children }: { children: ReactNode }) {
  const snapshot = useReadingSettings();
  useLayoutEffect(() => {
    // Hydration initially uses the server defaults. Read the saved browser
    // settings before changing CSS or mirroring the audio preference.
    const settings = readSettings();
    const root = document.documentElement;
    root.style.setProperty("--text-scale", String(settings.size / 100));
    root.style.setProperty("--leading", String(settings.leading));
    root.style.setProperty("--tracking", settings.tracking + "em");
    root.style.setProperty("--paragraph-gap", settings.paragraphGap + "em");
    root.style.setProperty("--measure", measure[settings.width]);
    root.style.setProperty("--prose-weight", settings.bold ? "700" : "500");
    root.dataset.field = settings.field;
    root.dataset.readingMotion = settings.reduced ? "reduce" : "full";
    root.dataset.backgroundArt = settings.background ? "on" : "off";
    root.dataset.customCursor = settings.cursor ? "on" : "off";
    if (sfx.isEnabled() !== settings.sound) sfx.setEnabled(settings.sound);
  }, [snapshot]);
  return (
    <ReducedMotionProvider force={snapshot.reduced}>
      {children}
    </ReducedMotionProvider>
  );
}

export function AttractorFieldLabel() {
  const { field } = useReadingSettings();
  return <span className="field-label">{field} field</span>;
}
