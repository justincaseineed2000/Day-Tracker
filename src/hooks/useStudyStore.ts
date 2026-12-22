import { useCallback, useEffect, useMemo, useState } from "react";

export type TimerMode = "countup" | "countdown" | "realtime";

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
  startTime: string;
  endTime: string;
}

export interface BreakEntry {
  id: string;
  label: string;
  minutes: number;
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

  const removeTask = useCallback((id: string) => {
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  }, []);

  const toggleTimer = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t;
        if (t.running) {
          const elapsed = t.startedAt
            ? Math.floor((Date.now() - t.startedAt) / 1000)
            : 0;
          return {
            ...t,
            running: false,
            startedAt: null,
            actualSeconds: t.actualSeconds + elapsed,
          };
        }
        return {
          ...t,
          running: true,
          startedAt: Date.now(),
          firstStartedAt: t.firstStartedAt ?? Date.now(),
          completed: false,
          completedAt: null,
        };
      }),
    }));
  }, []);

  const completeTask = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t;
        const elapsed =
          t.running && t.startedAt
            ? Math.floor((Date.now() - t.startedAt) / 1000)
            : 0;
        return {
          ...t,
          running: false,
          startedAt: null,
          actualSeconds: t.actualSeconds + elapsed,
          completed: true,
          completedAt: Date.now(),
        };
      }),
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
    setTimerMode,
    logManualTime,
    updateMeta,
  };
}
