import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmtClock } from "@/components/TaskList";
import { cn } from "@/lib/utils";
import type { BreakEntry } from "@/hooks/useStudyStore";
import type { ThemeDef } from "@/lib/theme";

const KEY = "study-planner-break";
type Running = { label: string; start: number; date: string };

export function BreakTimer({
  today,
  theme,
  onStart,
  onDone,
}: {
  today: string;
  theme: ThemeDef;
  onStart: () => void;
  onDone: (date: string, entry: BreakEntry) => void;
}) {
  const [running, setRunning] = useState<Running | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "null");
    } catch {
      return null;
    }
  });
  const [last, setLast] = useState<{ date: string; entry: BreakEntry } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const save = (value: Running | null) => {
    setRunning(value);
    try {
      localStorage.setItem(KEY, JSON.stringify(value));
    } catch {
      // storage blocked
    }
  };

  const start = () => {
    onStart();
    setLast(null);
    setNow(Date.now());
    save({ label: "Break", start: Date.now(), date: today });
  };

  const stop = () => {
    if (!running) return;
    const end = Date.now();
    const entry = {
      id: `${end}`,
      label: running.label.trim() || "Break",
      minutes: Math.max(1, Math.round((end - running.start) / 60000)),
      start: running.start,
      end,
    };
    onDone(running.date, entry);
    setLast({ date: running.date, entry });
    save(null);
  };

  const label = running?.label ?? last?.entry.label ?? "";
  const rename = (value: string) => {
    if (running) save({ ...running, label: value });
    else if (last) {
      const entry = { ...last.entry, label: value };
      setLast({ ...last, entry });
      onDone(last.date, entry);
    }
  };

  return (
    <div className="relative">
      <Button
        aria-pressed={!!running}
        className={running ? cn("text-white", theme.solid) : ""}
        variant={running ? "default" : "outline"}
        onClick={running ? stop : start}
      >
        {running ? `⏹ Stop break ${fmtClock((now - running.start) / 1000)}` : "☕ Break"}
      </Button>
      {(running || last) && (
        <div className={cn("absolute right-0 top-full z-50 mt-2 flex w-64 flex-wrap gap-1.5 rounded-xl border bg-white p-3 shadow-lg", theme.border)}>
          <span className="w-full text-xs text-slate-500">
            {running ? "What is this break? (optional)" : `Saved ${last!.entry.minutes} min. Name it:`}
          </span>
          {["Bath", "Breakfast", "Lunch", "Tea", "Dinner", "Nap"].map((x) => (
            <Button key={x} size="sm" variant={label === x ? "default" : "outline"} onClick={() => rename(x)}>{x}</Button>
          ))}
          <Input aria-label="Break name" placeholder="Other" value={label === "Break" ? "" : label} onChange={(e) => rename(e.target.value)} />
          {running ? (
            <Button size="sm" variant="ghost" onClick={() => save(null)}>Discard</Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setLast(null)}>Done</Button>
          )}
        </div>
      )}
    </div>
  );
}
