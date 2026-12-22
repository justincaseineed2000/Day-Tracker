import { useCallback, useEffect, useState } from "react";
import { THEMES, type ThemeKey } from "@/lib/theme";

const STORAGE_KEY = "study-planner-theme";

function load(): ThemeKey {
  if (typeof window === "undefined") return "pink";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && raw in THEMES) return raw as ThemeKey;
  } catch {
    // ignore
  }
  return "pink";
}

export function useTheme() {
  const [themeKey, setThemeKey] = useState<ThemeKey>(() => load());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, themeKey);
    } catch {
      // ignore
    }
  }, [themeKey]);

  const setTheme = useCallback((key: ThemeKey) => setThemeKey(key), []);

  return { themeKey, theme: THEMES[themeKey], setTheme };
}