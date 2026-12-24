import { useEffect, useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Clock, Moon, Coffee, BookOpen, Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { pauseMinutes } from "@/lib/pause";
import { cn } from "@/lib/utils";
import type { DayMeta, StudyTask } from "@/hooks/useStudyStore";
import type { ThemeDef } from "@/lib/theme";

interface DayBreakdownProps {
  nextMeta: DayMeta;
  tasks: StudyTask[];
  meta: DayMeta;
  date: string;
  theme: ThemeDef;
}

const DAY_MINUTES = 24 * 60;

const CATEGORY_COLORS: Record<string, string> = {
  Break: "#f59e0b",
  Sleep: "#6366f1",
  Others: "#94a3b8",
};

const SUB_COLORS: Record<string, string[]> = {
  Break: ["#f59e0b", "#fbbf24", "#fcd34d", "#d97706", "#b45309", "#92400e"],
  Sleep: ["#6366f1", "#818cf8", "#a5b4fc", "#4f46e5"],
  Others: ["#94a3b8", "#cbd5e1", "#64748b", "#475569"],
};

interface Slice {
  name: string;
  value: number;
  color: string;
  category: string;
}

function toNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function parseTime(value: string): number | null {
  if (!value || typeof value !== "string") return null;
  const parts = value.split(":");
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

function minutesBetween(start: string, end: string): number {
  const s = parseTime(start);
  const e = parseTime(end);
  if (s === null || e === null) return 0;
  let mins = e - s;
  if (mins < 0) mins += DAY_MINUTES;
  return mins;
}

function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function taskMinutes(t: StudyTask, now: number): number {
  const base = toNumber(t.actualSeconds);
  if (t.running && t.startedAt) {
    return (base + (now - t.startedAt) / 1000) / 60;
  }
  return base / 60;
}

export function DayBreakdown({ tasks, meta, nextMeta, date, theme }: DayBreakdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const todayISO = toISO(new Date(now));
  const isToday = date === todayISO;
  const isPast = date < todayISO;

  const { slices, totals, unaccounted } = useMemo(() => {
    const studyBySubject = new Map<string, number>();
    let studyTotal = 0;
    for (const t of tasks) {
      const mins = taskMinutes(t, now);
      if (!Number.isFinite(mins) || mins <= 0) continue;
      studyTotal += mins;
      const key = (t.subject ?? "").trim() || "Untitled";
      studyBySubject.set(key, (studyBySubject.get(key) ?? 0) + mins);
    }

    const breakByLabel = new Map<string, number>();
    let breakTotal = 0;
    for (const b of meta.breaks ?? []) {
      const mins = toNumber(b.minutes);
      if (mins <= 0) continue;
      breakTotal += mins;
      const key = (b.label ?? "").trim() || "Other";
      breakByLabel.set(key, (breakByLabel.get(key) ?? 0) + mins);
    }

    const paused = pauseMinutes(tasks, now, meta.breaks);
    if (paused > 0) {
      breakTotal += paused;
      let rest = paused;
      for (const t of tasks) {
        for (const p of t.pauses ?? []) {
          if (!p.label.trim()) continue;
          const mins = Math.min(rest, Math.max(0, (p.end ?? now) - p.start) / 60000);
          rest -= mins;
          breakByLabel.set(p.label.trim(), (breakByLabel.get(p.label.trim()) ?? 0) + mins);
        }
      }
      if (rest > 0.01) breakByLabel.set("Timer pauses", rest);
    }

    // A day's entry is the sleep that ends that morning. Time before midnight
    // belongs to the previous day, so this day also takes tonight's share from
    // the next day's entry.
    const bed = parseTime(meta.sleepTime);
    const whole = minutesBetween(meta.sleepTime, meta.wakeTime);
    const morning =
      bed !== null && whole > 0 && bed + whole >= DAY_MINUTES
        ? bed + whole - DAY_MINUTES
        : whole;
    const nextBed = parseTime(nextMeta.sleepTime);
    const nextWhole = minutesBetween(nextMeta.sleepTime, nextMeta.wakeTime);
    const tonight =
      nextBed !== null && nextWhole > 0 && nextBed + nextWhole >= DAY_MINUTES
        ? DAY_MINUTES - nextBed
        : 0;
    const sleepTotal = morning + tonight;

    const studySlices: Slice[] = [...studyBySubject.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name,
        value,
        color: theme.hexPalette[i % theme.hexPalette.length],
        category: "Study",
      }));

    const breakSlices: Slice[] = [...breakByLabel.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name,
        value,
        color: SUB_COLORS.Break[i % SUB_COLORS.Break.length],
        category: "Break",
      }));

    const sleepSlices: Slice[] =
      sleepTotal > 0
        ? [
            {
              name: "Sleep",
              value: sleepTotal,
              color: CATEGORY_COLORS.Sleep,
              category: "Sleep",
            },
          ]
        : [];

    const accounted = studyTotal + breakTotal + sleepTotal;
    const unaccounted = Math.max(0, DAY_MINUTES - accounted);

    const otherSlices: Slice[] =
      unaccounted > 0
        ? [
            {
              name: "Remaining",
              value: unaccounted,
              color: CATEGORY_COLORS.Others,
              category: "Others",
            },
          ]
        : [];

    const all = [
      ...studySlices,
      ...breakSlices,
      ...sleepSlices,
      ...otherSlices,
    ];

    return {
      slices: all,
      totals: {
        Study: studyTotal,
        Break: breakTotal,
        Sleep: sleepTotal,
        Others: unaccounted,
      },
      unaccounted,
    };
  }, [tasks, meta, nextMeta, now, theme]);

  const secondsLeftToday = useMemo(() => {
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    return Math.max(0, Math.floor((end.getTime() - now) / 1000));
  }, [now]);

  const liveRemainingMinutes = secondsLeftToday / 60;

  const hasData = slices.length > 0;

  const fmt = (mins: number) => {
    const safe = toNumber(mins);
    const rounded = Math.round(safe);
    const h = Math.floor(rounded / 60);
    const m = rounded % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const fmtCountdown = (totalSeconds: number) => {
    const safe = Math.max(0, Math.floor(toNumber(totalSeconds)));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${h}h ${pad(m)}m ${pad(s)}s`;
  };

  const pct = (mins: number) => {
    const safe = toNumber(mins);
    return Math.round((safe / DAY_MINUTES) * 100);
  };

  const categoryRows = [
    {
      key: "Study",
      icon: BookOpen,
      color: theme.text,
      bg: theme.soft,
    },
    { key: "Break", icon: Coffee, color: "text-amber-600", bg: "bg-amber-50" },
    { key: "Sleep", icon: Moon, color: "text-indigo-600", bg: "bg-indigo-50" },
    { key: "Others", icon: Clock, color: "text-slate-500", bg: "bg-slate-100" },
  ] as const;

  const loggedTotal = totals.Study + totals.Break + totals.Sleep;

  return (
    <Card
      className={cn(
        "rounded-2xl border bg-white shadow-md transition-colors duration-300",
        theme.border,
      )}
    >
      <CardHeader>
        <CardTitle
          className={cn(
            "flex items-center gap-2 font-serif text-lg transition-colors duration-300",
            theme.textStrong,
          )}
        >
          <Sparkles className={cn("h-5 w-5", theme.text)} />
          {isToday ? "Your 24 hours" : "Day breakdown"}
        </CardTitle>
        <CardDescription>
          {isToday
            ? "Live split of the day across study, breaks, sleep and everything else."
            : isPast
              ? "How this past day was spent across study, breaks, sleep and everything else."
              : "How this day is planned across study, breaks, sleep and everything else."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {!hasData ? (
          <div
            className={cn(
              "flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors duration-300",
              theme.border,
              theme.soft,
            )}
          >
            <Clock className={cn("mb-3 h-8 w-8", theme.text)} />
            <p
              className={cn(
                "text-sm font-medium transition-colors duration-300",
                theme.textStrong,
              )}
            >
              Nothing logged yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add study tasks, breaks and your sleep window to see the full-day
              breakdown.
            </p>
          </div>
        ) : (
          <>
            <div className="relative h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={98}
                    paddingAngle={2}
                    stroke="#ffffff"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {slices.map((s) => (
                      <Cell key={`${s.category}-${s.name}`} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      `${fmt(toNumber(value))} · ${pct(toNumber(value))}%`,
                      String(name),
                    ]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid rgba(148,163,184,0.3)",
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                {isToday ? (
                  <>
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">
                      Left today
                    </span>
                    <span
                      className={cn(
                        "font-mono text-xl font-bold tabular-nums transition-colors duration-300",
                        theme.textStrong,
                      )}
                    >
                      {fmtCountdown(secondsLeftToday)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {fmt(liveRemainingMinutes)} of 24h
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">
                      {isPast ? "Logged" : "Planned"}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-xl font-bold tabular-nums transition-colors duration-300",
                        theme.textStrong,
                      )}
                    >
                      {fmt(loggedTotal)}
                    </span>
                    <span className="text-xs text-muted-foreground">of 24h</span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {categoryRows.map((row) => {
                const mins = toNumber(totals[row.key]);
                const Icon = row.icon;
                const subSlices = slices.filter((s) => s.category === row.key);
                return (
                  <div
                    key={row.key}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-lg transition-colors duration-300",
                            row.bg,
                          )}
                        >
                          <Icon className={cn("h-4 w-4", row.color)} />
                        </span>
                        <span className="text-sm font-medium text-slate-800">
                          {row.key === "Others" ? "Remaining" : row.key}
                        </span>
                      </span>
                      <span className="flex items-baseline gap-2">
                        <span className="font-mono text-sm tabular-nums text-slate-700">
                          {fmt(mins)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {pct(mins)}%
                        </span>
                      </span>
                    </div>

                    {subSlices.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-9">
                        {subSlices.map((s) => (
                          <span
                            key={`${row.key}-${s.name}`}
                            className="flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-xs text-slate-600 shadow-sm"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: s.color }}
                            />
                            {s.name}
                            <span className="font-mono tabular-nums text-slate-400">
                              {fmt(s.value)}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {unaccounted > 0 && (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-muted-foreground">
                {fmt(unaccounted)} of the day is still unlogged — add tasks,
                breaks or set your sleep window to fill it in.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
