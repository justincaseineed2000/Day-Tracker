import type { StudyTask } from "@/hooks/useStudyStore";

// Minutes inside started tasks' time spans in which no task was being focused on.
// Overlapping tasks are merged so the same minutes are never counted twice.
export function pauseMinutes(tasks: StudyTask[], now: number): number {
  const spans = tasks
    .filter((t) => t.firstStartedAt)
    .map((t) => [t.firstStartedAt as number, t.completedAt ?? now])
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let end = 0;
  for (const [a, b] of spans) {
    total += Math.max(0, b - Math.max(a, end));
    end = Math.max(end, b);
  }
  const focus = tasks
    .filter((t) => t.firstStartedAt)
    .reduce(
      (s, t) =>
        s + t.actualSeconds * 1000 + (t.running && t.startedAt ? now - t.startedAt : 0),
      0,
    );
  return Math.max(0, total - focus) / 60000;
}
