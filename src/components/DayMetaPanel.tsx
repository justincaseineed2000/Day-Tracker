import { useState } from "react";
import { Clock, Coffee, Moon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TimePicker } from "@/components/TimePicker";
import { cn } from "@/lib/utils";
import type { BreakEntry, DayMeta } from "@/hooks/useStudyStore";
import type { ThemeDef } from "@/lib/theme";

interface DayMetaPanelProps {
  meta: DayMeta;
  onChange: (patch: Partial<DayMeta>) => void;
  theme: ThemeDef;
}

const BREAK_PRESETS = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Coffee",
  "Nap",
  "Bath",
  "Others",
] as const;

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function parseTime(value: string): number | null {
  if (!value) return null;
  const [h, m] = value.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

function minutesBetween(start: string, end: string): number {
  const s = parseTime(start);
  const e = parseTime(end);
  if (s === null || e === null) return 0;
  let mins = e - s;
  if (mins < 0) mins += 24 * 60;
  return mins;
}

function fmt(mins: number): string {
  const safe = Number.isFinite(mins) ? Math.round(mins) : 0;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function DayMetaPanel({ meta, onChange, theme }: DayMetaPanelProps) {
  const [preset, setPreset] = useState<string>("");
  const [label, setLabel] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [minutes, setMinutes] = useState("");

  const breaks = meta.breaks ?? [];
  const [editing, setEditing] = useState<BreakEntry | null>(null);
  const [pins, setPins] = useState<{ label: string; minutes: number }[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("study-planner-pins") ?? "[]");
    } catch {
      return [];
    }
  });
  const savePins = (next: { label: string; minutes: number }[]) => {
    setPins(next);
    try {
      localStorage.setItem("study-planner-pins", JSON.stringify(next));
    } catch {
      // storage blocked
    }
  };
  const saveEdit = () => {
    if (!editing || !(editing.minutes > 0)) return;
    onChange({
      breaks: breaks.map((b) =>
        b.id === editing.id ? { ...editing, label: editing.label.trim() || "Break" } : b,
      ),
    });
    setEditing(null);
  };

  const addBreak = (entry: { label: string; minutes: number }) => {
    const mins = Math.round(entry.minutes);
    if (!Number.isFinite(mins) || mins <= 0) return;
    const newEntry: BreakEntry = {
      id: uid(),
      label: entry.label.trim() || "Break",
      minutes: mins,
    };
    onChange({ breaks: [...breaks, newEntry] });
  };

  const addCustomBreak = () => {
    const fromRange = minutesBetween(start, end);
    const manual = Number(minutes);
    const mins = fromRange > 0 ? fromRange : manual;
    if (!Number.isFinite(mins) || mins <= 0) return;
    const name =
      preset === "Others" || !preset ? label.trim() || "Break" : preset;
    addBreak({ label: name, minutes: mins });
    setPreset("");
    setLabel("");
    setStart("");
    setEnd("");
    setMinutes("");
  };

  const removeBreak = (id: string) => {
    onChange({ breaks: breaks.filter((b) => b.id !== id) });
  };

  const sleepMins = minutesBetween(meta.sleepTime, meta.wakeTime);
  const breakTotal = breaks.reduce(
    (s, b) => s + (Number.isFinite(b.minutes) ? b.minutes : 0),
    0,
  );

  const customRangeMins = minutesBetween(start, end);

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
          <Moon className="h-5 w-5 text-indigo-500" />
          Sleep &amp; breaks
        </CardTitle>
        <CardDescription>
          These feed straight into the 24-hour pie chart.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <TimePicker
            id="sleep-time"
            label="Sleep at"
            value={meta.sleepTime}
            onChange={(v) => onChange({ sleepTime: v })}
            theme={theme}
          />
          <TimePicker
            id="wake-time"
            label="Wake at"
            value={meta.wakeTime}
            onChange={(v) => onChange({ wakeTime: v })}
            theme={theme}
          />
        </div>

        {sleepMins > 0 && (
          <p className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
            <Moon className="h-3.5 w-3.5" />
            {fmt(sleepMins)} of sleep logged
          </p>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="flex items-center gap-2">
              <Coffee className="h-4 w-4 text-amber-500" />
              Breaks
            </Label>
            {breakTotal > 0 && (
              <span className="text-xs font-medium text-amber-700">
                {fmt(breakTotal)} total
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {BREAK_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPreset(p)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  preset === p
                    ? cn("border-transparent text-white", theme.solid)
                    : cn(
                        "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100",
                      ),
                )}
              >
                {p}
              </button>
            ))}
          </div>

          {pins.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Pinned</span>
              {pins.map((p) => (
                <span key={p.label} className={cn("flex items-center rounded-full border text-xs", theme.border, theme.soft, theme.softText)}>
                  <button type="button" className="py-1 pl-3 pr-1" onClick={() => addBreak(p)}>
                    + {p.label} {fmt(p.minutes)}
                  </button>
                  <button type="button" className="py-1 pl-1 pr-2.5" aria-label={`Unpin ${p.label}`} onClick={() => savePins(pins.filter((x) => x.label !== p.label))}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {breaks.length > 0 && (
            <div className="space-y-2">
              {breaks.map((b) => (
                editing?.id === b.id ? (
                <div key={b.id} className="flex flex-wrap items-center gap-2">
                  <Input
                    className="w-40"
                    aria-label="Break name"
                    value={editing.label}
                    onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                  />
                  <Input
                    className="w-24"
                    type="number"
                    aria-label="Break minutes"
                    value={editing.minutes || ""}
                    onChange={(e) => setEditing({ ...editing, minutes: Number(e.target.value) })}
                  />
                  <Button size="sm" onClick={saveEdit}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                </div>
                ) : (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2"
                >
                  <span className="text-sm text-slate-700">{b.label}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-sm tabular-nums text-slate-600">
                      {fmt(b.minutes)}
                    </span>
                    <button type="button" className="text-xs text-slate-500 underline" onClick={() => setEditing(b)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-xs text-slate-500 underline"
                      onClick={() =>
                        savePins([...pins.filter((p) => p.label !== b.label), { label: b.label, minutes: b.minutes }])
                      }
                    >
                      Pin
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBreak(b.id)}
                      className="text-slate-400 transition-colors hover:text-rose-500"
                      aria-label={`Remove ${b.label}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </span>
                </div>
                )
              ))}
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
            <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Clock className="h-3.5 w-3.5" />
              Pick a break, then set its time range or minutes
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <TimePicker
                id="break-start"
                label="From"
                value={start}
                onChange={setStart}
                theme={theme}
              />
              <TimePicker
                id="break-end"
                label="To"
                value={end}
                onChange={setEnd}
                theme={theme}
              />
            </div>
            {customRangeMins > 0 && (
              <p className={cn("text-xs font-medium", theme.text)}>
                Range = {fmt(customRangeMins)}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              {(preset === "Others" || !preset) && (
                <Input
                  placeholder="Label (e.g. Walk)"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="sm:flex-1"
                />
              )}
              <Input
                type="number"
                min={1}
                placeholder="Minutes"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="sm:w-28"
              />
              <Button
                type="button"
                onClick={addCustomBreak}
                disabled={!preset && !label.trim()}
                className={cn(
                  "rounded-lg text-white transition-colors duration-300",
                  theme.solid,
                  theme.solidHover,
                )}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}