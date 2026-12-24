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
  const [name, setName] = useState("");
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

  const start = (label: string) => {
    onStart();
    setNow(Date.now());
    save({ label, start: Date.now(), date: today });
    setName("");
  };

  const stop = () => {
    if (!running) return;
    const end = Date.now();
    onDone(running.date, {
      id: `${end}`,
      label: running.label,
      minutes: Math.max(1, Math.round((end - running.start) / 60000)),
      start: running.start,
      end,
    });
    save(null);
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2 rounded-2xl border bg-white p-4 shadow-sm", theme.border)}>
      <span className={cn("font-serif font-bold", theme.textStrong)}>Break timer</span>
      {running ? (
        <>
          <span>{running.label}</span>
          <span className="font-mono text-2xl font-bold tabular-nums">{fmtClock((now - running.start) / 1000)}</span>
          <Button className={cn("text-white", theme.solid)} onClick={stop}>Stop and save</Button>
          <Button variant="ghost" onClick={() => save(null)}>Discard</Button>
        </>
      ) : (
        <>
          {["Bath", "Breakfast", "Lunch", "Tea", "Dinner", "Nap"].map((x) => (
            <Button key={x} size="sm" variant="outline" onClick={() => start(x)}>{x}</Button>
          ))}
          <Input className="w-40" aria-label="Other break name" placeholder="Other break" value={name} onChange={(e) => setName(e.target.value)} />
          <Button size="sm" variant="outline" disabled={!name.trim()} onClick={() => start(name.trim())}>Start</Button>
        </>
      )}
    </div>
  );
}
