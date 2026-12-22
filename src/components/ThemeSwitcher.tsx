import { Palette } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { THEMES, THEME_ORDER, type ThemeKey } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface ThemeSwitcherProps {
  value: ThemeKey;
  onChange: (key: ThemeKey) => void;
}

export function ThemeSwitcher({ value, onChange }: ThemeSwitcherProps) {
  const active = THEMES[value];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition",
            "hover:border-slate-300 hover:bg-slate-50",
          )}
        >
          <Palette className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{active.label}</span>
          <span
            className={cn("h-3.5 w-3.5 rounded-full", active.swatch)}
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 rounded-xl p-2 shadow-lg">
        <p className="px-2 pb-1.5 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Theme color
        </p>
        <div className="grid grid-cols-2 gap-0.5">
          {THEME_ORDER.map((key) => {
            const t = THEMES[key];
            const isActive = key === value;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange(key)}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition",
                  isActive
                    ? "bg-slate-100 font-semibold text-slate-900"
                    : "text-slate-600 hover:bg-slate-50",
                )}
              >
                <span
                  className={cn("h-3.5 w-3.5 rounded-full shadow-sm", t.swatch)}
                  aria-hidden
                />
                {t.label}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}