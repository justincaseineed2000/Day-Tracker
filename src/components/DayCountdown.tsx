import { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, Hourglass, Sunrise } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ThemeDef } from "@/lib/theme";

interface DayCountdownProps {
  date: string;
  theme: ThemeDef;
}

function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fmtCountdown(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function DayCountdown({ date, theme }: DayCountdownProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const todayISO = toISO(now);
  const isToday = date === todayISO;
  const isPast = date < todayISO;

  const secondsLeftToday = (() => {
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  })();

  const daysAway = (() => {
    const [y, m, d] = date.split("-").map(Number);
    const target = new Date(y, m - 1, d);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round(
      (target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
    );
  })();

  if (isToday) {
    return (
      <Card
        className={cn(
          "rounded-2xl border-0 bg-gradient-to-br text-white shadow-md transition-colors duration-300",
          theme.gradient,
        )}
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-serif text-lg text-white">
            <Hourglass className="h-5 w-5 text-white/80" />
            Time left today
          </CardTitle>
          <CardDescription className="text-white/80">
            Make the most of what's left of the day.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-4xl font-bold tabular-nums tracking-tight">
            {fmtCountdown(secondsLeftToday)}
          </p>
          <p className="mt-2 text-xs text-white/70">until midnight</p>
        </CardContent>
      </Card>
    );
  }

  if (isPast) {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-serif text-lg text-slate-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            Day complete
          </CardTitle>
          <CardDescription>This day has already passed.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-3xl font-bold tabular-nums text-slate-400">
            {Math.abs(daysAway)} {Math.abs(daysAway) === 1 ? "day" : "days"} ago
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Review or update what you logged.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border-amber-200 bg-amber-50/70 shadow-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-serif text-lg text-amber-900">
          <Sunrise className="h-5 w-5 text-amber-500" />
          Upcoming day
        </CardTitle>
        <CardDescription className="text-amber-800/80">
          Plan ahead and set your targets.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="font-mono text-3xl font-bold tabular-nums text-amber-900">
          {daysAway} {daysAway === 1 ? "day" : "days"} away
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-800/80">
          <CalendarClock className="h-3.5 w-3.5" />
          Not started yet
        </p>
      </CardContent>
    </Card>
  );
}