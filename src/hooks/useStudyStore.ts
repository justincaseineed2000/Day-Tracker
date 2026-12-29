import { useCallback, useEffect, useMemo, useState } from "react";

export type TimerMode = "countup" | "countdown" | "realtime" | "open";

export interface Pause {
  label: string;
  start: number;
  end: number | null;
}

export interface StudyTask {
  id: string;
  date: string;
  subject: string;
  content: string;
  allottedMinutes: number;
  actualSeconds: number;
  timerMode: TimerMode;
  running: boolean;
  startedAt: number | null;
  completed: boolean;
  completedAt: number | null;
  firstStartedAt?: number | null;
  pauses?: Pause[];
  movedTo?: string;
  startTime: string;
  endTime: string;
}

export interface BreakEntry {
  id: string;
  label: string;
  minutes: number;
  start?: number;
  end?: number;
}

export interface DayMeta {
  sleepTime: string;
  wakeTime: string;
  breaks: BreakEntry[];
}

export const EMPTY_META: DayMeta = {
  sleepTime: "",
  wakeTime: "",
  breaks: [],
};

interface StoreState {
  tasks: StudyTask[];
  meta: Record<string, DayMeta>;
}

const STORAGE_KEY = "study-planner-v1";

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function closePauses(t: StudyTask, now: number): Pause[] {
  return (t.pauses ?? []).map((p) => (p.end ? p : { ...p, end: now }));
}

function pause(t: StudyTask, now: number): StudyTask {
  const ran = t.startedAt ? Math.max(0, Math.floor((now - t.startedAt) / 1000)) : 0;
  return {
    ...t,
    running: false,
    startedAt: null,
    actualSeconds: t.actualSeconds + ran,
    pauses: [...closePauses(t, now), { label: "", start: now, end: null }],
  };
}

function begin(t: StudyTask, now: number): StudyTask {
  return {
    ...t,
    running: true,
    startedAt: now,
    firstStartedAt: t.firstStartedAt ?? now,
    completed: false,
    completedAt: null,
    pauses: closePauses(t, now),
  };
}

function load(): StoreState {
  if (typeof window === "undefined") {
    return { tasks: [], meta: {} };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { tasks: [], meta: {} };
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      meta: parsed.meta && typeof parsed.meta === "object" ? parsed.meta : {},
    };
  } catch {
    return { tasks: [], meta: {} };
  }
}

export function useStudyStore() {
  const [state, setState] = useState<StoreState>(() => load());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const addTask = useCallback(
    (input: {
      date: string;
      subject: string;
      content: string;
      allottedMinutes: number;
      timerMode?: TimerMode;
      startTime?: string;
      endTime?: string;
    }) => {
      const task: StudyTask = {
        id: uid(),
        date: input.date,
        subject: input.subject,
        content: input.content,
        allottedMinutes: input.allottedMinutes,
        actualSeconds: 0,
        timerMode: input.timerMode ?? "countup",
        running: false,
        startedAt: null,
        completed: false,
        completedAt: null,
        startTime: input.startTime ?? "",
        endTime: input.endTime ?? "",
      };
      setState((s) => ({ ...s, tasks: [...s.tasks, task] }));
    },
    [],
  );

  // Untouched tasks move. Tasks with time logged stay (to keep that day's record)
  // and a copy with the remaining planned time goes to the new date.
  const moveTasks = useCallback((ids: string[], date: string) => {
    setState((s) => {
      const copies: StudyTask[] = [];
      const tasks = s.tasks.map((t) => {
        if (!ids.includes(t.id) || t.completed || t.running || t.movedTo || t.date === date) return t;
        if (!t.firstStartedAt && !t.actualSeconds) return { ...t, date };
        const left = t.allottedMinutes - Math.round(t.actualSeconds / 60);
        const open = t.allottedMinutes === 0;
        copies.push({
          ...t,
          id: uid(),
          date,
          // Nothing left of the target: carry it over as "no target".
          allottedMinutes: open ? 0 : Math.max(0, left),
          timerMode: !open && left <= 0 ? "open" : t.timerMode,
          actualSeconds: 0,
          firstStartedAt: null,
          pauses: [],
        });
        const pauses = (t.pauses ?? []).map((p) => (p.end ? p : { ...p, end: p.start }));
        return { ...t, pauses, movedTo: date };
      });
      return { ...s, tasks: [...tasks, ...copies] };
    });
  }, []);

  const removeTask = useCallback((id: string) => {
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  }, []);

  const toggleTimer = useCallback((id: string) => {
    setState((s) => {
      const now = Date.now();
      const starting = !s.tasks.find((t) => t.id === id)?.running;
      return {
        ...s,
        tasks: s.tasks.map((t) => {
          if (t.id === id) return starting ? begin(t, now) : pause(t, now);
          return starting && t.running ? pause(t, now) : t;
        }),
      };
    });
  }, []);

  const completeTask = useCallback((id: string, at = Date.now()) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t;
        const p = t.running ? pause(t, at) : t;
        return { ...p, pauses: closePauses(p, at), completed: true, completedAt: at };
      }),
    }));
  }, []);

  const patchTask = useCallback((id: string, patch: Partial<StudyTask>) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const setTimerMode = useCallback((id: string, mode: TimerMode) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, timerMode: mode } : t)),
    }));
  }, []);

  const logManualTime = useCallback((id: string, minutes: number) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              actualSeconds: Math.max(0, Math.round(minutes * 60)),
              running: false,
              startedAt: null,
              firstStartedAt: null,
              pauses: [],
            }
          : t,
      ),
    }));
  }, []);

  const updateMeta = useCallback((date: string, patch: Partial<DayMeta>) => {
    setState((s) => ({
      ...s,
      meta: {
        ...s.meta,
        [date]: { ...(s.meta[date] ?? EMPTY_META), ...patch },
      },
    }));
  }, []);

  return {
    tasks: state.tasks,
    meta: state.meta,
    addTask,
    removeTask,
    toggleTimer,
    completeTask,
    patchTask,
    moveTasks,
    setTimerMode,
    logManualTime,
    updateMeta,
  };
}
