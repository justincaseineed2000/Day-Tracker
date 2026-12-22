import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ClockPickerProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  theme?: unknown;
  className?: string;
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

function parse(value: string): { hour24: number; minute: number } {
  const [h, m] = (value || "00:00").split(":").map((n) => parseInt(n, 10));
  return {
    hour24: Number.isNaN(h) ? 0 : h,
    minute: Number.isNaN(m) ? 0 : m,
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

const SIZE = 200;
const CENTER = SIZE / 2;
const R = 84;

function hourAngle(h12: number): number {
  return (h12 % 12) * 30;
}

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.sin(a),
    y: CENTER - radius * Math.cos(a),
  };
}

export function ClockPicker({
  value,
  onChange,
  id,
  label,
  className,
}: ClockPickerProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"hour" | "minute">("hour");

  const { hour24, minute } = parse(value);
  const isPm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  const commit = (h24: number, min: number) =>
    onChange(`${pad(h24)}:${pad(min)}`);

  const setHour12 = (h12: number) => {
    let h24 = h12 % 12;
    if (isPm) h24 += 12;
    commit(h24, minute);
    setMode("minute");
  };

  const setMinute = (min: number) => {
    commit(hour24, min);
  };

  const toggleMeridiem = (pm: boolean) => {
    let h24 = hour24 % 12;
    if (pm) h24 += 12;
    commit(h24, minute);
  };

  const handAngle = mode === "hour" ? hourAngle(hour12) : minute * 6;
  const handLen = mode === "hour" ? 52 : 66;

  return (
    <div className={cn("relative", className)}>
      {label && <p className="mb-1 text-xs font-medium text-slate-600">{label}</p>}
      <button
        id={id}
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setMode("hour");
        }}
        className={cn(
          "flex h-8 w-28 items-center justify-between gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-mono tabular-nums text-slate-700 transition",
          "hover:border-pink-300 hover:bg-pink-50",
          open && "border-pink-500 ring-2 ring-pink-500/20",
        )}
      >
        <span>
          {pad(hour24)}:{pad(minute)}
        </span>
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5 text-slate-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setMode("hour")}
                className={cn(
                  "rounded-lg px-3 py-1 font-mono text-2xl font-bold tabular-nums transition",
                  mode === "hour"
                    ? "bg-pink-100 text-pink-800"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                {pad(hour12)}
              </button>
              <span className="font-mono text-2xl font-bold text-slate-300">
                :
              </span>
              <button
                type="button"
                onClick={() => setMode("minute")}
                className={cn(
                  "rounded-lg px-3 py-1 font-mono text-2xl font-bold tabular-nums transition",
                  mode === "minute"
                    ? "bg-pink-100 text-pink-800"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                {pad(minute)}
              </button>
              <div className="ml-1 flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => toggleMeridiem(false)}
                  className={cn(
                    "rounded px-1.5 py-0.5 text-xs font-bold transition",
                    !isPm
                      ? "bg-pink-600 text-white"
                      : "text-slate-400 hover:bg-slate-100",
                  )}
                >
                  AM
                </button>
                <button
                  type="button"
                  onClick={() => toggleMeridiem(true)}
                  className={cn(
                    "rounded px-1.5 py-0.5 text-xs font-bold transition",
                    isPm
                      ? "bg-pink-600 text-white"
                      : "text-slate-400 hover:bg-slate-100",
                  )}
                >
                  PM
                </button>
              </div>
            </div>

            <div className="relative mx-auto mt-3 h-52 w-52">
              <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full">
                <circle cx={CENTER} cy={CENTER} r={R} className="fill-slate-50" />
                {Array.from({ length: 60 }, (_, i) => {
                  const isMajor = i % 5 === 0;
                  const outer = R;
                  const inner = isMajor ? R - 8 : R - 4;
                  const a = (i * 6 * Math.PI) / 180;
                  return (
                    <line
                      key={i}
                      x1={CENTER + inner * Math.sin(a)}
                      y1={CENTER - inner * Math.cos(a)}
                      x2={CENTER + outer * Math.sin(a)}
                      y2={CENTER - outer * Math.cos(a)}
                      className={isMajor ? "stroke-slate-300" : "stroke-slate-200"}
                      strokeWidth={isMajor ? 1.5 : 1}
                    />
                  );
                })}
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={CENTER + handLen * Math.sin((handAngle * Math.PI) / 180)}
                  y2={CENTER - handLen * Math.cos((handAngle * Math.PI) / 180)}
                  className="stroke-pink-500"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx={CENTER} cy={CENTER} r="4" className="fill-pink-600" />
              </svg>

              {mode === "hour"
                ? HOURS.map((h) => {
                    const { x, y } = polar(hourAngle(h), R - 22);
                    const active = h === hour12;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setHour12(h)}
                        style={{
                          left: `${(x / SIZE) * 100}%`,
                          top: `${(y / SIZE) * 100}%`,
                        }}
                        className={cn(
                          "absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-mono text-sm font-semibold tabular-nums transition",
                          active
                            ? "bg-pink-600 text-white shadow"
                            : "text-slate-600 hover:bg-pink-100",
                        )}
                      >
                        {h}
                      </button>
                    );
                  })
                : MINUTES.map((m) => {
                    const { x, y } = polar(m * 6, R - 22);
                    const active = m === minute;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMinute(m)}
                        style={{
                          left: `${(x / SIZE) * 100}%`,
                          top: `${(y / SIZE) * 100}%`,
                        }}
                        className={cn(
                          "absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums transition",
                          active
                            ? "bg-pink-600 text-white shadow"
                            : "text-slate-600 hover:bg-pink-100",
                        )}
                      >
                        {pad(m)}
                      </button>
                    );
                  })}
            </div>

            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                className="h-7 rounded-md bg-pink-600 px-3 text-xs hover:bg-pink-700"
                onClick={() => setOpen(false)}
              >
                Done
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ClockPicker;