import { useState } from "react";
import { Plus, Clock, BookOpen, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ClockPicker } from "@/components/ClockPicker";
import { cn } from "@/lib/utils";
import type { TimerMode } from "@/hooks/useStudyStore";
import type { ThemeDef } from "@/lib/theme";

export interface NewTaskInput {
  subject: string;
  content: string;
  startTime: string;
  endTime: string;
  allottedMinutes: number;
  timerMode: TimerMode;
}

interface TaskFormProps {
  onAdd: (task: NewTaskInput) => void;
  theme: ThemeDef;
}

function loadSubjects(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem("study-planner-subjects") ?? "[]");
    const tasks = JSON.parse(localStorage.getItem("study-planner-v1") ?? "{}").tasks ?? [];
    return [...new Set<string>([...saved, ...tasks.map((t: { subject: string }) => t.subject)])].filter(Boolean);
  } catch {
    return [];
  }
}

export function TaskForm({ onAdd, theme }: TaskFormProps) {
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [hours, setHours] = useState("1");
  const [minutes, setMinutes] = useState("0");
  const [timerMode, setTimerMode] = useState<TimerMode>("countup");
  const [subjects, setSubjects] = useState<string[]>(loadSubjects);
  const [showList, setShowList] = useState(false);
  const matches = subjects.filter(
    (x) => subjects.includes(subject) || x.toLowerCase().includes(subject.trim().toLowerCase()),
  );
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(0, parseInt(hours || "0", 10) || 0);
    const m = Math.max(0, Math.min(59, parseInt(minutes || "0", 10) || 0));
    const total = h * 60 + m;

    if (!subject.trim()) {
      setError("Please enter a subject.");
      return;
    }
    if (total <= 0) {
      setError("Planned time must be greater than zero.");
      return;
    }

    const name = subject.trim();
    if (!subjects.some((x) => x.toLowerCase() === name.toLowerCase())) {
      const next = [...subjects, name];
      setSubjects(next);
      try {
        localStorage.setItem("study-planner-subjects", JSON.stringify(next));
      } catch {
        // storage full or blocked
      }
    }
    onAdd({
      subject: subject.trim(),
      content: content.trim(),
      startTime,
      endTime,
      allottedMinutes: total,
      timerMode,
    });

    setSubject("");
    setContent("");
    setHours("1");
    setMinutes("0");
    setError("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "rounded-2xl border border-slate-200 p-5 transition-colors duration-300 lg:p-6",
        theme.soft,
      )}
    >
      <h3
        className={cn(
          "flex items-center gap-2 font-serif text-base font-bold transition-colors duration-300",
          theme.textStrong,
        )}
      >
        <Plus className={cn("h-4 w-4", theme.text)} />
        Add a study target
      </h3>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div className="min-w-56 flex-1 space-y-1.5">
          <Label
            htmlFor="subject"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Subject
          </Label>
          <div className="relative">
          <Input
            autoComplete="off"
            onFocus={() => setShowList(true)}
            onClick={() => setShowList(true)}
            onInput={() => setShowList(true)}
            onBlur={() => setShowList(false)}
            onKeyDown={(e) => e.key === "Escape" && setShowList(false)}
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Organic Chemistry"
            className="rounded-lg bg-white"
          />
          {showList && matches.length > 0 && (
            <ul
              className={cn(
                "absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-xl border bg-white p-1 shadow-lg",
                theme.border,
              )}
            >
              {matches.map((x) => (
                <li key={x}>
                  <button
                    type="button"
                    className={cn(
                      "w-full rounded-lg px-3 py-1.5 text-left text-sm",
                      x === subject
                        ? cn(theme.solid, "text-white")
                        : cn(theme.softText, "hover:bg-slate-100"),
                    )}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSubject(x);
                      setShowList(false);
                    }}
                  >
                    {x}
                  </button>
                </li>
              ))}
            </ul>
          )}
          </div>
        </div>

        <div className="min-w-72 flex-[2] space-y-1.5">
          <Label
            htmlFor="content"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
          >
            <ListChecks className="h-3.5 w-3.5" />
            Content / syllabus to complete
          </Label>
          <Textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="e.g. Chapter 4 — reaction mechanisms, practice problems 1–20"
            rows={1}
            className="min-h-9 rounded-lg bg-white"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-slate-600">
            Timer type
          </Label>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setTimerMode("countup")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition",
                timerMode === "countup"
                  ? cn(theme.solid, "text-white")
                  : "text-slate-500 hover:bg-slate-100",
              )}
            >
              H:M:S tracker
            </button>
            <button
              type="button"
              onClick={() => setTimerMode("realtime")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition",
                timerMode === "realtime"
                  ? cn(theme.solid, "text-white")
                  : "text-slate-500 hover:bg-slate-100",
              )}
            >
              Real time
            </button>
          </div>
        </div>

        {timerMode === "realtime" && (
          <>
            <ClockPicker
              label="Start time"
              value={startTime}
              onChange={setStartTime}
              theme={theme}
            />
            <ClockPicker
              label="End time"
              value={endTime}
              onChange={setEndTime}
              theme={theme}
            />
          </>
        )}

        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Clock className="h-3.5 w-3.5" />
            Planned time
          </Label>
          <div className="flex items-center gap-2">
            <div className="flex w-20 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
              <Input
                type="number"
                min={0}
                max={23}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className={cn(
                  "h-7 border-0 bg-transparent p-0 text-center font-mono text-lg font-bold tabular-nums shadow-none focus-visible:ring-0 transition-colors duration-300",
                  theme.textStrong,
                )}
                aria-label="Planned hours"
              />
              <span className="text-xs font-medium text-slate-400">hrs</span>
            </div>
            <div className="flex w-20 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
              <Input
                type="number"
                min={0}
                max={59}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className={cn(
                  "h-7 border-0 bg-transparent p-0 text-center font-mono text-lg font-bold tabular-nums shadow-none focus-visible:ring-0 transition-colors duration-300",
                  theme.textStrong,
                )}
                aria-label="Planned minutes"
              />
              <span className="text-xs font-medium text-slate-400">min</span>
            </div>
          </div>
        </div>

        <Button
          type="submit"
          className={cn(
            "rounded-lg text-white transition-colors duration-300",
            theme.solid,
            theme.solidHover,
          )}
        >
          <Plus className="h-4 w-4" />
          Add target
        </Button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </form>
  );
}
