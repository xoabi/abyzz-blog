export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = Exclude<Theme, "system">;

export const THEME_STORAGE_KEY = "abyzz:theme";
export const LEGACY_THEME_STORAGE_KEY = "abyzz-theme";
export const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

export function parseTheme(value: string | null): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

// This function also runs in the inline script, so it has no free variables.
export function resolveTheme(
  storedChoice: string | null,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (storedChoice === "light" || storedChoice === "dark") return storedChoice;
  return systemPrefersDark ? "dark" : "light";
}

export const initializeTheme = `((resolve) => {
  let mode = null;
  try {
    mode = localStorage.getItem("${THEME_STORAGE_KEY}") ?? localStorage.getItem("${LEGACY_THEME_STORAGE_KEY}");
  } catch {}
  const theme = resolve(mode, matchMedia("${SYSTEM_THEME_QUERY}").matches);
  const root = document.documentElement;
  root.dataset.theme = theme;
  if (navigator.connection?.saveData) root.dataset.saveData = "true";
  root.style.colorScheme = theme;
  const color = getComputedStyle(root).getPropertyValue("--bg").trim();
  if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
})(${resolveTheme.toString()});`;
