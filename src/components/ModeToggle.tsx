import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ModeToggle() {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("study-planner-mode");
      if (saved) return saved === "dark";
    } catch {
      // storage blocked
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const toggle = () => {
    setDark(!dark);
    try {
      localStorage.setItem("study-planner-mode", dark ? "light" : "dark");
    } catch {
      // storage blocked
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
