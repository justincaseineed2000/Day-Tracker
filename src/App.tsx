import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Flame,
  GraduationCap,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CalendarGrid } from "@/components/CalendarGrid";
import { DayMetaPanel } from "@/components/DayMetaPanel";
import { TaskForm } from "@/components/TaskForm";
import { TaskList } from "@/components/TaskList";
import { DayCountdown } from "@/components/DayCountdown";
import { DayBreakdown } from "@/components/DayBreakdown";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { EMPTY_META, useStudyStore } from "@/hooks/useStudyStore";
import { WeeklySummary } from "@/components/WeeklySummary";
import { ModeToggle } from "@/components/ModeToggle";
import { ActiveTimer } from "@/components/ActiveTimer";
import { useRealtime } from "@/hooks/useRealtime";
import { BreakTimer } from "@/components/BreakTimer";
import { MoveTask } from "@/components/MoveTask";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function prettyDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function nextDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const n = new Date(y, m - 1, d + 1);
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

export default function App() {
  const {
    tasks,
    meta,
    addTask,
    removeTask,
    toggleTimer,
    completeTask,
    patchTask,
    moveTasks,
    setTimerMode,
    logManualTime,
    updateMeta,
  } = useStudyStore();

  const { themeKey, theme, setTheme } = useTheme();

  const [view, setView] = useState<"calendar" | "tracker">("calendar");
  const [month, setMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => toISO(new Date()));

  const todayISO = useMemo(() => toISO(new Date()), []);

  const taskCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of tasks) {
      counts[t.date] = (counts[t.date] ?? 0) + 1;
    }
    return counts;
  }, [tasks]);

  const [notice, clearNotice] = useRealtime(tasks, todayISO, toggleTimer, completeTask);
  const active =
    tasks.find((t) => t.running) ??
    tasks
      .filter((t) => !t.completed && t.pauses?.some((p) => !p.end))
      .sort((a, b) => b.pauses![b.pauses!.length - 1].start - a.pauses![a.pauses!.length - 1].start)[0];

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.date === selectedDate),
    [tasks, selectedDate],
  );

  const openDate = (iso: string) => {
    setSelectedDate(iso);
    setView("tracker");
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  const totalAllotted = dayTasks.reduce((s, t) => s + t.allottedMinutes, 0);
  const totalActual = dayTasks.reduce(
    (s, t) => s + Math.round(t.actualSeconds / 60),
    0,
  );

  const relativeLabel =
    selectedDate === todayISO
      ? "Today"
      : selectedDate < todayISO
        ? "Past day"
        : "Upcoming day";

  return (
    <div
      className={cn(
        "min-h-screen bg-gradient-to-b transition-colors duration-300",
        theme.pageBg,
      )}
    >
      <header className="border-b border-slate-900/10 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-6 py-4 lg:px-10">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm transition-colors duration-300",
                theme.solid,
              )}
            >
              <GraduationCap className="h-5 w-5" />
            </span>
            <div>
              <h1
                className={cn(
                  "font-serif text-xl font-bold leading-tight transition-colors duration-300",
                  theme.textStrong,
                )}
              >
                Study Planner
              </h1>
              <p className="text-xs text-muted-foreground">
                Plan targets, track real time
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <BreakTimer
                  today={todayISO}
                  theme={theme}
                  onStart={() => {
                    const t = tasks.find((x) => x.running);
                    if (t) toggleTimer(t.id);
                  }}
                  onDone={(date, entry) =>
                    updateMeta(date, {
                      breaks: [...(meta[date]?.breaks ?? []).filter((b) => b.id !== entry.id), entry],
                    })
                  }
                />
            <ModeToggle />
            <ThemeSwitcher value={themeKey} onChange={setTheme} />
            {view === "tracker" && (
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={() => setView("calendar")}
              >
                <ArrowLeft className="h-4 w-4" />
                Calendar
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-6 py-6 lg:px-10 lg:py-8">
        {notice && (
          <button type="button" onClick={clearNotice} className={cn("mb-4 w-full rounded-xl p-3 text-sm font-semibold text-white", theme.solid)}>
            ⏰ {notice} (tap to dismiss)
          </button>
        )}
        {view === "calendar" ? (
          <div className="flex flex-col gap-6 xl:flex-row">
            <div className="min-w-0 flex-1">
              <CalendarGrid
                month={month}
                selectedDate={selectedDate}
                taskCounts={taskCounts}
                onSelectMonth={setMonth}
                onOpenDate={openDate}
                theme={theme}
              />
            </div>

            <div className="flex shrink-0 flex-col gap-6 xl:w-80">
              <DayCountdown date={todayISO} theme={theme} />
              <WeeklySummary tasks={tasks} theme={theme} />
              <div
                className={cn(
                  "rounded-2xl border bg-white p-5 shadow-md transition-colors duration-300",
                  theme.border,
                )}
              >
                <h3
                  className={cn(
                    "flex items-center gap-2 font-serif text-lg font-bold transition-colors duration-300",
                    theme.textStrong,
                  )}
                >
                  <Flame className={cn("h-5 w-5", theme.text)} />
                  This month
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div
                    className={cn(
                      "rounded-xl p-3 transition-colors duration-300",
                      theme.soft,
                    )}
                  >
                    <p
                      className={cn(
                        "text-xs font-medium transition-colors duration-300",
                        theme.text,
                      )}
                    >
                      Study days
                    </p>
                    <p
                      className={cn(
                        "mt-1 font-mono text-2xl font-bold tabular-nums transition-colors duration-300",
                        theme.textStrong,
                      )}
                    >
                      {Object.keys(taskCounts).length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-100 p-3">
                    <p className="text-xs font-medium text-slate-600">
                      Total tasks
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-800">
                      {tasks.length}
                    </p>
                  </div>
                </div>
                <p className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Click any date to open its tracker.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-6 xl:flex-row">
              <div className="flex min-w-0 flex-1 flex-col gap-6">
                <div
                  className={cn(
                    "rounded-2xl border bg-white p-6 shadow-md transition-colors duration-300",
                    theme.border,
                  )}
                >
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p
                        className={cn(
                          "text-xs font-semibold uppercase tracking-wide transition-colors duration-300",
                          theme.text,
                        )}
                      >
                        Tracker · {relativeLabel}
                      </p>
                      <h2
                        className={cn(
                          "font-serif text-2xl font-bold transition-colors duration-300 lg:text-3xl",
                          theme.textStrong,
                        )}
                      >
                        {prettyDate(selectedDate)}
                      </h2>
                    </div>
                    <div className="flex gap-2">
                      <span
                        className={cn(
                          "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-300",
                          theme.soft,
                          theme.softText,
                        )}
                      >
                        <Timer className="h-3.5 w-3.5" />
                        {totalAllotted}m planned
                      </span>
                      <span
                        className={cn(
                          "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
                          totalActual > totalAllotted
                            ? "bg-rose-50 text-rose-700"
                            : "bg-emerald-50 text-emerald-700",
                        )}
                      >
                        {totalActual}m actual
                      </span>
                    </div>
                  </div>

                  <TaskForm
                    theme={theme}
                    onAdd={(t) => addTask({ ...t, date: selectedDate })}
                  />
                </div>

                {active && (
                  <ActiveTimer
                    key={active.id}
                    task={active}
                    theme={theme}
                    onToggle={toggleTimer}
                    onComplete={completeTask}
                    onPatch={patchTask}
                  />
                )}

                <TaskList
                  tasks={dayTasks}
                  theme={theme}
                  onRemove={removeTask}
                  onToggleTimer={toggleTimer}
                  onComplete={completeTask}
                  onSetTimerMode={setTimerMode}
                  onLogManual={logManualTime}
                  onPatch={patchTask}
                  onMove={moveTasks}
                />

                {dayTasks.filter((t) => !t.completed && !t.running && !t.movedTo).length > 1 && (
                  <MoveTask
                    key={selectedDate}
                    label="Move all unfinished tasks"
                    from={selectedDate}
                    onMove={(date) => moveTasks(dayTasks.map((t) => t.id), date)}
                  />
                )}
              </div>

              <div className="flex shrink-0 flex-col gap-6 xl:w-96">
                <DayBreakdown
                  tasks={dayTasks}
                  meta={meta[selectedDate] ?? EMPTY_META}
                  date={selectedDate}
                  nextMeta={meta[nextDay(selectedDate)] ?? EMPTY_META}
                  theme={theme}
                />
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <DayCountdown date={selectedDate} theme={theme} />
              <DayMetaPanel
                meta={meta[selectedDate] ?? EMPTY_META}
                theme={theme}
                onChange={(patch) => updateMeta(selectedDate, patch)}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
