"use client";

import {
  LEGACY_THEME_STORAGE_KEY,
  parseTheme,
  resolveTheme,
  SYSTEM_THEME_QUERY,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type Theme,
} from "@/lib/theme";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

type ThemeContextValue = {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_EVENT = "abyzz-theme-change";
let currentTheme: Theme | undefined;

function readStoredTheme(): Theme {
  try {
    const storage = window.localStorage;
    return parseTheme(
      storage.getItem(THEME_STORAGE_KEY) ??
        storage.getItem(LEGACY_THEME_STORAGE_KEY)
    );
  } catch {
    return "system";
  }
}

function getThemeSnapshot(): Theme {
  currentTheme ??= readStoredTheme();
  return currentTheme;
}

function subscribeToTheme(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (
      event.storageArea !== window.localStorage ||
      (event.key !== THEME_STORAGE_KEY &&
        event.key !== LEGACY_THEME_STORAGE_KEY &&
        event.key !== null)
    ) {
      return;
    }
    currentTheme = readStoredTheme();
    callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function subscribeToSystemTheme(callback: () => void): () => void {
  const media = window.matchMedia(SYSTEM_THEME_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.matchMedia(SYSTEM_THEME_QUERY).matches
    ? "dark"
    : "light";
}

let transitionTimer: number | undefined;
let themeColorFrame: number | undefined;

function refreshThemeColor(root: HTMLElement) {
  if (themeColorFrame !== undefined) {
    window.cancelAnimationFrame(themeColorFrame);
  }

  function update() {
    const color = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (color) {
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
    }
    themeColorFrame = undefined;
  }

  // Animation frames pause in background tabs.
  if (document.hidden) {
    update();
    return;
  }

  // Let the page paint the theme before looking up its computed token for browser chrome.
  themeColorFrame = window.requestAnimationFrame(() => {
    themeColorFrame = window.requestAnimationFrame(update);
  });
}

function applyTheme(theme: Theme): void {
  const resolved = resolveTheme(theme, getSystemTheme() === "dark");
  const root = document.documentElement;

  if (root.dataset.theme === resolved) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta?.getAttribute("content") === "Canvas") {
      refreshThemeColor(root);
    }
    return;
  }
  root.classList.add("theme-switch");
  window.clearTimeout(transitionTimer);
  transitionTimer = window.setTimeout(
    () => root.classList.remove("theme-switch"),
    200
  );
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  refreshThemeColor(root);
}

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}): ReactNode {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    () => "system" as Theme
  );
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    () => "dark" as ResolvedTheme
  );
  const resolvedTheme = resolveTheme(theme, systemTheme === "dark");

  useEffect(() => {
    applyTheme(getThemeSnapshot());
  }, [theme, resolvedTheme]);

  const setTheme = useCallback((nextTheme: Theme): void => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Apply the selection even when it cannot be persisted.
    }

    currentTheme = nextTheme;
    applyTheme(nextTheme);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [theme, resolvedTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}
