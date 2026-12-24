import { useEffect, useState } from "react";
import type { StudyTask } from "@/hooks/useStudyStore";

// Starts and completes "Real time" tasks on schedule while the page is open.
export function useRealtime(
  tasks: StudyTask[],
  today: string,
  start: (id: string) => void,
  complete: (id: string, at: number) => void,
) {
  const [alert, setAlert] = useState("");
  useEffect(() => {
    const check = () => {
      const now = Date.now();
      for (const t of tasks) {
        if (t.timerMode !== "realtime" || t.completed) continue;
        const [h, m] = t.startTime.split(":").map(Number);
        const [y, mo, d] = t.date.split("-").map(Number);
        const from = new Date(y, mo - 1, d, h, m).getTime();
        const to = from + t.allottedMinutes * 60000;
        if (t.firstStartedAt) {
          if (now >= to) complete(t.id, to);
        } else if (t.date === today && now >= from && now < to) {
          start(t.id);
          const text = `${t.subject} has started`;
          setAlert(text);
          try {
            if (Notification.permission === "granted") new Notification(text);
          } catch {
            // some phone browsers do not allow this
          }
        }
      }
    };
    check();
    const id = window.setInterval(check, 1000);
    return () => window.clearInterval(id);
  }, [tasks, today, start, complete]);
  return [alert, () => setAlert("")] as const;
}
