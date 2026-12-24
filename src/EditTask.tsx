import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StudyTask } from "@/hooks/useStudyStore";

export function EditTask({
  task,
  onSave,
  onClose,
}: {
  task: StudyTask;
  onSave: (patch: Partial<StudyTask>) => void;
  onClose: () => void;
}) {
  const [f, setF] = useState({
    subject: task.subject,
    content: task.content,
    minutes: task.allottedMinutes,
    startTime: task.startTime,
    endTime: task.endTime,
  });
  const toMin = (v: string) => Number(v.split(":")[0]) * 60 + Number(v.split(":")[1]);
  const realtime = task.timerMode === "realtime";
  const minutes = realtime ? (toMin(f.endTime) - toMin(f.startTime) + 1440) % 1440 : f.minutes;
  const valid = f.subject.trim() && (task.timerMode === "open" || minutes > 0);

  return (
    <div className="mt-3 flex flex-wrap items-end gap-2 text-xs">
      <label>Subject<Input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></label>
      <label className="flex-1">Content<Input value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></label>
      {task.timerMode === "countup" && (
        <label>Planned minutes<Input type="number" min={1} value={f.minutes || ""} onChange={(e) => setF({ ...f, minutes: Number(e.target.value) })} /></label>
      )}
      {realtime && (
        <>
          <label>Start<Input type="time" value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} /></label>
          <label>End<Input type="time" value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} /></label>
        </>
      )}
      <Button
        size="sm"
        disabled={!valid}
        onClick={() => {
          onSave({
            subject: f.subject.trim(),
            content: f.content.trim(),
            allottedMinutes: minutes,
            startTime: f.startTime,
            endTime: f.endTime,
          });
          onClose();
        }}
      >
        Save
      </Button>
      <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
    </div>
  );
}
