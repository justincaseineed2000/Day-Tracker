import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmtClock } from "@/components/TaskList";
import { cn } from "@/lib/utils";
import type { StudyTask } from "@/hooks/useStudyStore";
import type { ThemeDef } from "@/lib/theme";

export function ActiveTimer({
  task,
  theme,
  onToggle,
  onComplete,
  onPatch,
}: {
  task: StudyTask;
  theme: ThemeDef;
  onToggle: (id: string) => void;
  onComplete: (id: string) => void;
  onPatch: (id: string, patch: Partial<StudyTask>) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const pauses = task.pauses ?? [];
  const [confirmedAt, setConfirmedAt] = useState(0);
  const current = task.running ? undefined : pauses.find((p) => !p.end);
  const focus =
    task.actualSeconds +
    (task.running && task.startedAt ? Math.max(0, (now - task.startedAt) / 1000) : 0);
  const shown = current ? (now - current.start) / 1000 : focus;
  const target = task.allottedMinutes * 60;
  const done = target ? Math.min(100, (focus / target) * 100) : 0;
  const run = task.running && task.startedAt ? (now - task.startedAt) / 1000 : 0;
  // Ask after an hour past the target (or 3 hours of one unbroken run), then hourly.
  const stale =
    task.running &&
    (target ? focus > target + 3600 : run > 3 * 3600) &&
    now - confirmedAt > 3600000;
  const day = new Date(`${task.date}T00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const name = (label: string) =>
    onPatch(task.id, { pauses: pauses.map((p) => (p === current ? { ...p, label } : p)) });

  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-2xl border bg-white p-5 shadow-md", theme.border)}>
      <p className={cn("font-serif text-lg font-bold", theme.textStrong)}>{task.subject}</p>
      <p className="text-xs text-slate-500">Task dated {day}</p>
      {stale && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-2 text-sm font-semibold">
          Still studying?
          <Button size="sm" variant="outline" onClick={() => setConfirmedAt(now)}>Yes</Button>
          <Button size="sm" variant="outline" onClick={() => onToggle(task.id)}>No, pause</Button>
          <span className="w-full text-center text-xs font-normal text-slate-500">
            If you stopped earlier, correct the time with “Log time” on that day.
          </span>
        </div>
      )}
      <div
        className={cn("rounded-full p-3", theme.text)}
        style={{ background: `conic-gradient(currentColor ${done}%, rgba(148,163,184,.25) 0)` }}
      >
        <div className="flex h-52 w-52 flex-col items-center justify-center rounded-full bg-white">
          <span className="text-xs uppercase text-slate-500">{current ? "On break" : "Focus"}</span>
          <span className="font-mono text-4xl font-bold tabular-nums">{fmtClock(shown)}</span>
          <span className="text-xs text-slate-500">
            {target
              ? focus > target
                ? `Over by ${fmtClock(focus - target)}`
                : `${fmtClock(target - focus)} left`
              : "No target"}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button className={cn("text-white", theme.solid, theme.solidHover)} onClick={() => onToggle(task.id)}>
          {task.running ? "Pause / Break" : "Resume"}
        </Button>
        <Button variant="outline" onClick={() => onComplete(task.id)}>Complete</Button>
        {target > 0 &&
          [5, 10, 20].map((m) => (
            <Button key={m} variant="outline" onClick={() => onPatch(task.id, { allottedMinutes: task.allottedMinutes + m })}>
              +{m} min
            </Button>
          ))}
      </div>
      {current && (
        <div className="flex max-w-md flex-wrap justify-center gap-2">
          {["Lunch", "Tea", "Dinner", "Nap"].map((x) => (
            <Button key={x} size="sm" variant={current.label === x ? "default" : "outline"} onClick={() => name(x)}>
              {x}
            </Button>
          ))}
          <Input aria-label="Name this break" placeholder="Name this break" value={current.label} onChange={(e) => name(e.target.value)} />
        </div>
      )}
    </div>
  );
}
