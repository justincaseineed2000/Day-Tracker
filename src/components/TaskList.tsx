import { MoveTask } from "@/components/MoveTask";
import { EditTask } from "@/components/EditTask";
import { useEffect, useState } from "react";
import {
  Check,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StudyTask as Task } from "@/hooks/useStudyStore";
import type { ThemeDef } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface Props {
  onPatch: (id: string, patch: Partial<Task>) => void;
  onMove: (ids: string[], date: string) => void;
  tasks: Task[];
  theme: ThemeDef;
  onRemove: (id: string) => void;
  onToggleTimer: (id: string) => void;
  onComplete: (id: string) => void;
  onSetTimerMode: (id: string, mode: "countup" | "countdown") => void;
  onLogManual: (id: string, minutes: number) => void;
}

export function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function fmtMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function useLiveSeconds(task: Task): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!task.running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [task.running]);

  if (task.running && task.startedAt) {
    return task.actualSeconds + Math.round((now - task.startedAt) / 1000);
  }
  return task.actualSeconds;
}

function ManualLog({
  task,
  theme,
  onLog,
}: {
  task: Task;
  theme: ThemeDef;
  onLog: (m: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");

  const submit = () => {
    const h = Math.max(0, parseInt(hours || "0", 10) || 0);
    const m = Math.max(0, parseInt(minutes || "0", 10) || 0);
    const total = h * 60 + m;
    if (total <= 0) return;
    onLog(total);
    setOpen(false);
    setHours("");
    setMinutes("");
  };

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "h-8 rounded-lg px-2 text-xs text-slate-500 transition-colors duration-300",
          theme.text,
        )}
        onClick={() => setOpen(true)}
      >
        <Clock className="h-3.5 w-3.5" />
        Log time
      </Button>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-lg border p-1.5 transition-colors duration-300",
        theme.border,
        theme.soft,
      )}
    >
      <div className="flex items-center gap-1">
        <Input
          type="number"
          min={0}
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          placeholder="0"
          className="h-7 w-12 bg-white px-1.5 text-center text-xs"
        />
        <span className="text-xs text-slate-500">h</span>
      </div>
      <div className="flex items-center gap-1">
        <Input
          type="number"
          min={0}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          placeholder="0"
          className="h-7 w-12 bg-white px-1.5 text-center text-xs"
        />
        <span className="text-xs text-slate-500">m</span>
      </div>
      <Button
        size="sm"
        className={cn(
          "h-7 rounded-md px-2 text-xs text-white transition-colors duration-300",
          theme.solid,
          theme.solidHover,
        )}
        onClick={submit}
      >
        Save
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 rounded-md px-1.5 text-xs text-slate-500"
        onClick={() => setOpen(false)}
      >
        Cancel
      </Button>
    </div>
  );
}

function TaskRow({
  task,
  theme,
  onRemove,
  onToggleTimer,
  onComplete,
  onSetTimerMode,
  onLogManual,
  onPatch,
  onMove,
}: {
  onPatch: (id: string, patch: Partial<Task>) => void;
  onMove: (ids: string[], date: string) => void;
  task: Task;
  theme: ThemeDef;
  onRemove: (id: string) => void;
  onToggleTimer: (id: string) => void;
  onComplete: (id: string) => void;
  onSetTimerMode: (id: string, mode: "countup" | "countdown") => void;
  onLogManual: (id: string, minutes: number) => void;
}) {
  const liveSeconds = useLiveSeconds(task);
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!task.firstStartedAt || task.completed) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [task.firstStartedAt, task.completed, task.running]);
  const elapsedSeconds = task.firstStartedAt
    ? Math.max(
        liveSeconds,
        Math.floor(((task.completedAt ?? now) - task.firstStartedAt) / 1000),
      )
    : liveSeconds;
  const actualMinutes = Math.round(liveSeconds / 60);
  const diff = task.allottedMinutes - actualMinutes;
  const over = diff < 0;
  const hasActual = liveSeconds > 0;

  return (
    <li
      className={cn(
        "rounded-2xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md",
        task.completed
          ? "border-emerald-200 bg-emerald-50/40"
          : "border-slate-200",
      )}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex min-w-56 flex-1 items-center gap-2">
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors duration-300",
              task.completed
                ? "bg-emerald-600 text-white"
                : cn(theme.soft, theme.softText),
            )}
          >
            {task.completed ? (
              <Check className="h-4 w-4" />
            ) : (
              task.subject.slice(0, 1).toUpperCase()
            )}
          </span>
          <div className="min-w-0">
            <h4 className="truncate font-semibold text-slate-900">
              {task.subject}
            </h4>
            {task.content && (
              <p className="truncate text-xs text-muted-foreground">
                {task.content}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {task.allottedMinutes ? `Allotted ${fmtMinutes(task.allottedMinutes)}` : "No target"}
            {task.timerMode === "realtime" && ` · ${task.startTime}–${task.endTime}`}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors duration-300",
              theme.soft,
              theme.softText,
            )}
          >
            Focus {fmtClock(liveSeconds)}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-600">
            Elapsed {fmtClock(elapsedSeconds)}
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-amber-700">
            Break {fmtClock(elapsedSeconds - liveSeconds)}
          </span>
          {hasActual && task.allottedMinutes > 0 && (
            <span
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                over
                  ? "bg-rose-50 text-rose-700"
                  : "bg-emerald-50 text-emerald-700",
              )}
            >
              {over ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              {over ? "+" : "-"}
              {fmtMinutes(Math.abs(diff))}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={task.running ? "outline" : "default"}
            className={cn(
              "h-8 rounded-lg px-3 text-xs transition-colors duration-300",
              !task.running && cn("text-white", theme.solid, theme.solidHover),
            )}
            onClick={() => onToggleTimer(task.id)}
          >
            {task.running ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {hasActual ? "Resume" : "Start"}
              </>
            )}
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-lg px-3 text-xs"
            onClick={() => onComplete(task.id)}
            disabled={task.completed}
          >
            <Check className="h-3.5 w-3.5" />
            Complete
          </Button>

          <ManualLog
            task={task}
            theme={theme}
            onLog={(m) => onLogManual(task.id, m)}
          />

          {hasActual && !task.running && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 rounded-lg px-2 text-xs text-slate-400 hover:text-slate-700"
              onClick={() => onLogManual(task.id, 0)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}

          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => setEditing(!editing)}>
            Edit
          </Button>

          <button
            type="button"
            onClick={() => onRemove(task.id)}
            className="text-slate-300 transition-colors hover:text-rose-600"
            aria-label="Remove task"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {task.movedTo ? (
        <p className="mt-2 text-xs text-slate-500">Moved to {task.movedTo.split("-").reverse().join("-")}</p>
      ) : (
        !task.completed &&
        !task.running && (
          <div className="mt-2">
            <MoveTask label="Move to another day" from={task.date} onMove={(d) => onMove([task.id], d)} />
          </div>
        )
      )}
      {editing && (
        <EditTask task={task} onSave={(p) => onPatch(task.id, p)} onClose={() => setEditing(false)} />
      )}
    </li>
  );
}

export function TaskList({
  tasks,
  theme,
  onRemove,
  onToggleTimer,
  onComplete,
  onSetTimerMode,
  onLogManual,
  onPatch,
  onMove,
}: Props) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-10 text-center">
        <div
          className={cn(
            "mx-auto flex h-12 w-12 items-center justify-center rounded-xl transition-colors duration-300",
            theme.soft,
            theme.text,
          )}
        >
          <Clock className="h-6 w-6" />
        </div>
        <h3 className="mt-3 font-serif text-lg font-bold text-slate-800">
          No targets yet
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Add a subject and what you plan to cover. Then start the timer — or
          log the hours and minutes you already spent.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {tasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          theme={theme}
          onRemove={onRemove}
          onToggleTimer={onToggleTimer}
          onComplete={onComplete}
          onSetTimerMode={onSetTimerMode}
          onLogManual={onLogManual}
          onPatch={onPatch}
          onMove={onMove}
        />
      ))}
    </ul>
  );
}
