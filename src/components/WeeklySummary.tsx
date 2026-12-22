import { cn } from "@/lib/utils";
import type { StudyTask } from "@/hooks/useStudyStore";
import type { ThemeDef } from "@/lib/theme";

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const fmt = (s: number) => {
  const m = Math.round(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};

export function WeeklySummary({ tasks, theme }: { tasks: StudyTask[]; theme: ThemeDef }) {
  const start = new Date();
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // Monday
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const totals: Record<string, number> = {};
  for (const t of tasks) {
    if (t.date < iso(start) || t.date > iso(end)) continue;
    const live = t.running && t.startedAt ? (Date.now() - t.startedAt) / 1000 : 0;
    const key = t.subject.trim();
    totals[key] = (totals[key] ?? 0) + t.actualSeconds + live;
  }
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((sum, r) => sum + r[1], 0);

  return (
    <div className={cn("rounded-2xl border bg-white p-5 shadow-md", theme.border)}>
      <h3 className={cn("font-serif text-lg font-bold", theme.textStrong)}>This week</h3>
      <p className="text-xs text-muted-foreground">Focus time, Monday to Sunday: {fmt(total)}</p>
      {rows.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">No study targets this week.</p>
      )}
      <ul className="mt-3 space-y-2">
        {rows.map(([subject, seconds]) => (
          <li key={subject}>
            <div className="flex justify-between gap-2 text-sm">
              <span className="truncate">{subject}</span>
              <span className={cn("shrink-0 font-mono text-xs", theme.text)}>{fmt(seconds)}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-100">
              <div
                className={cn("h-2 rounded-full", theme.solid)}
                style={{ width: `${total ? (seconds / rows[0][1]) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
