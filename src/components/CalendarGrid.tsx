import { useMemo } from "react";
import { ChevronLeft, ChevronRight, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ThemeDef } from "@/lib/theme";

interface CalendarGridProps {
  month: Date;
  selectedDate: string;
  taskCounts: Record<string, number>;
  onSelectMonth: (d: Date) => void;
  onOpenDate: (iso: string) => void;
  theme: ThemeDef;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function buildGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = first.getDay();
  const start = new Date(first);
  start.setDate(first.getDate() - startOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function CalendarGrid({
  month,
  selectedDate,
  taskCounts,
  onSelectMonth,
  onOpenDate,
  theme,
}: CalendarGridProps) {
  const todayISO = toISO(new Date());
  const days = useMemo(() => buildGrid(month), [month]);

  const monthLabel = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const shiftMonth = (delta: number) => {
    onSelectMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  };

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white p-6 shadow-md transition-colors duration-300 lg:p-8",
        theme.border,
      )}
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2
            className={cn(
              "font-serif text-2xl font-bold transition-colors duration-300 lg:text-3xl",
              theme.textStrong,
            )}
          >
            {monthLabel}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Click any date to open its study tracker
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 rounded-lg"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-lg px-3 text-xs"
            onClick={() => onSelectMonth(new Date())}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 rounded-lg"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-2">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="pb-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-400"
          >
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => {
          const iso = toISO(d);
          const inMonth = d.getMonth() === month.getMonth();
          const isToday = iso === todayISO;
          const isSelected = iso === selectedDate;
          const isPast = iso < todayISO;
          const count = taskCounts[iso] ?? 0;

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onOpenDate(iso)}
              className={cn(
                "group relative flex h-24 flex-col items-start justify-between rounded-xl border p-2.5 text-left transition lg:h-28",
                inMonth
                  ? cn(
                      "border-slate-200 bg-white hover:shadow-sm",
                      theme.hoverBorder,
                      theme.hoverBg,
                    )
                  : "border-transparent bg-slate-50/60 text-slate-300 hover:bg-slate-100",
                isSelected && cn("bg-white ring-1", theme.ring),
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full font-mono text-sm font-semibold tabular-nums transition-colors duration-300",
                  isToday
                    ? cn(theme.solid, "text-white")
                    : inMonth
                      ? isPast
                        ? "text-slate-400"
                        : "text-slate-700"
                      : "text-slate-300",
                )}
              >
                {d.getDate()}
              </span>

              {count > 0 && (
                <span
                  className={cn(
                    "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition-colors duration-300",
                    theme.soft,
                    theme.softText,
                  )}
                >
                  <Circle
                    className={cn("h-1.5 w-1.5", theme.text)}
                    fill="currentColor"
                  />
                  {count} {count === 1 ? "task" : "tasks"}
                </span>
              )}

              <span
                className={cn(
                  "pointer-events-none absolute inset-x-2 bottom-1.5 hidden text-center text-xs font-medium transition-colors duration-300 group-hover:block",
                  theme.text,
                )}
              >
                {isPast ? "Review" : "Open"} tracker →
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}