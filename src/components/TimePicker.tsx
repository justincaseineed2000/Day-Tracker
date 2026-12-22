import { useEffect, useMemo, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ThemeDef } from "@/lib/theme";

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  id?: string;
  theme: ThemeDef;
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

function toParts(value: string): {
  hour: number;
  minute: number;
  period: "AM" | "PM";
} {
  if (!value) return { hour: 9, minute: 0, period: "AM" };
  const [hRaw, mRaw] = value.split(":").map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 9;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const period: "AM" | "PM" = h >= 12 ? "PM" : "AM";
  let hour12 = h % 12;
  if (hour12 === 0) hour12 = 12;
  return { hour: hour12, minute: m, period };
}

function toValue(hour: number, minute: number, period: "AM" | "PM"): string {
  let h24 = hour % 12;
  if (period === "PM") h24 += 12;
  const hh = String(h24).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${hh}:${mm}`;
}

function fmtDisplay(value: string): string {
  if (!value) return "Select time";
  const { hour, minute, period } = toParts(value);
  return `${hour}:${String(minute).padStart(2, "0")} ${period}`;
}

const SIZE = 176;
const CENTER = SIZE / 2;
const RIM = 74;
const NUMBER_RADIUS = 56;

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(rad),
    y: CENTER + radius * Math.sin(rad),
  };
}

function hourAngle(hour12: number): number {
  return (hour12 % 12) * 30;
}

function minuteAngle(minute: number): number {
  return minute * 6;
}

export function TimePicker({ value, onChange, label, id, theme }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"hour" | "minute">("hour");
  const wrapRef = useRef<HTMLDivElement>(null);

  const { hour, minute, period } = useMemo(() => toParts(value), [value]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const commit = (h: number, m: number, p: "AM" | "PM") => {
    onChange(toValue(h, m, p));
  };

  const selectHour = (h: number) => {
    commit(h, minute, period);
    setMode("minute");
  };

  const selectMinute = (m: number) => {
    commit(hour, m, period);
  };

  const setPeriod = (p: "AM" | "PM") => {
    commit(hour, minute, p);
  };

  const items = mode === "hour" ? HOURS : MINUTES;
  const activeIndex =
    mode === "hour" ? HOURS.indexOf(hour) : MINUTES.indexOf(minute);

  const handAngle = mode === "hour" ? hourAngle(hour) : minuteAngle(minute);
  const handEnd = polar(handAngle, NUMBER_RADIUS - 6);

  const ticks = Array.from({ length: 60 }, (_, i) => i);

  return (
    <div ref={wrapRef} className="relative">
      {label && (
        <span className="mb-1 block text-xs font-medium text-slate-600">
          {label}
        </span>
      )}
      <button
        id={id}
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setMode("hour");
        }}
        className={cn(
          "flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm transition-colors focus:outline-none",
          theme.hoverBorder,
          open && cn("ring-2", theme.ring),
        )}
      >
        <span
          className={cn("font-mono tabular-nums", !value && "text-slate-400")}
        >
          {fmtDisplay(value)}
        </span>
        <Clock className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-center gap-1">
            <button
              type="button"
              onClick={() => setMode("hour")}
              className={cn(
                "rounded-lg px-2 py-0.5 font-mono text-xl font-semibold tabular-nums transition-colors",
                mode === "hour"
                  ? cn(theme.solid, "text-white")
                  : "text-slate-700 hover:bg-slate-100",
              )}
            >
              {String(hour).padStart(2, "0")}
            </button>
            <span className="text-xl font-semibold text-slate-300">:</span>
            <button
              type="button"
              onClick={() => setMode("minute")}
              className={cn(
                "rounded-lg px-2 py-0.5 font-mono text-xl font-semibold tabular-nums transition-colors",
                mode === "minute"
                  ? cn(theme.solid, "text-white")
                  : "text-slate-700 hover:bg-slate-100",
              )}
            >
              {String(minute).padStart(2, "0")}
            </button>
            <div className="ml-2 flex flex-col gap-0.5">
              {(["AM", "PM"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-xs font-semibold transition-colors",
                    period === p
                      ? cn(theme.solid, "text-white")
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center">
            <svg
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="select-none"
            >
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RIM}
                className="fill-slate-50 stroke-slate-200"
                strokeWidth={1}
              />

              {ticks.map((t) => {
                const isHour = t % 5 === 0;
                const outer = polar(t * 6, RIM - 2);
                const inner = polar(t * 6, RIM - (isHour ? 9 : 6));
                return (
                  <line
                    key={t}
                    x1={outer.x}
                    y1={outer.y}
                    x2={inner.x}
                    y2={inner.y}
                    className={isHour ? "stroke-slate-400" : "stroke-slate-300"}
                    strokeWidth={isHour ? 2 : 1}
                    strokeLinecap="round"
                  />
                );
              })}

              <circle
                cx={CENTER}
                cy={CENTER}
                r={3}
                fill={theme.hex}
              />

              {activeIndex >= 0 && (
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={handEnd.x}
                  y2={handEnd.y}
                  stroke={theme.hex}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              )}

              {items.map((item, i) => {
                const angle =
                  mode === "hour" ? hourAngle(item) : minuteAngle(item);
                const pos = polar(angle, NUMBER_RADIUS);
                const isActive = i === activeIndex;
                return (
                  <g
                    key={item}
                    onClick={() =>
                      mode === "hour" ? selectHour(item) : selectMinute(item)
                    }
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={12}
                      fill={isActive ? theme.hex : "transparent"}
                      className={cn(!isActive && "hover:opacity-20")}
                      style={!isActive ? { fill: theme.hex, opacity: 0 } : undefined}
                    />
                    <text
                      x={pos.x}
                      y={pos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className={cn(
                        "pointer-events-none font-mono text-xs tabular-nums",
                        isActive ? "fill-white" : "fill-slate-700",
                      )}
                    >
                      {String(item).padStart(2, "0")}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 flex justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-slate-500"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Clear
            </Button>
            <Button
              type="button"
              size="sm"
              className={cn(
                "text-white transition-colors duration-300",
                theme.solid,
                theme.solidHover,
              )}
              onClick={() => setOpen(false)}
            >
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}