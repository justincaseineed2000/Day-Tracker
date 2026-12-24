import type { BreakEntry, StudyTask } from "@/hooks/useStudyStore";

// Minutes inside started tasks' time spans in which no task was being focused on.
// Overlapping tasks are merged so the same minutes are never counted twice.
export function pauseMinutes(tasks: StudyTask[], now: number, breaks: BreakEntry[] = []): number {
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
  // Timed breaks already appear as breaks, so don't count them again as pauses.
  let timed = 0;
  for (const br of breaks) {
    if (!br.start || !br.end) continue;
    let done = br.start;
    for (const [a, b] of spans) {
      timed += Math.max(0, Math.min(b, br.end) - Math.max(a, done));
      done = Math.max(done, Math.min(b, br.end));
    }
  }
  return Math.max(0, total - focus - timed) / 60000;
}
