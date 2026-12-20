/** Monday-start week key YYYY-MM-DD for a timestamp (local time). */
export function weekStart(ts: number | Date): Date {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d;
}

export function dayKey(ts: number | Date): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

/**
 * Weekly streak: consecutive weeks meeting the goal, counting back from the current week.
 * The current week counts only once the goal is met; if not yet met it doesn't break the streak.
 */
export function weeklyStreak(workoutTimes: number[], goal: number, now: number = Date.now()): number {
  if (goal <= 0) return 0;
  const counts = new Map<number, number>();
  for (const t of workoutTimes) {
    const k = weekStart(t).getTime();
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  let streak = 0;
  const cursor = weekStart(now);
  if ((counts.get(cursor.getTime()) ?? 0) >= goal) streak++;
  for (;;) {
    cursor.setDate(cursor.getDate() - 7);
    if ((counts.get(cursor.getTime()) ?? 0) >= goal) streak++;
    else break;
  }
  return streak;
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDurationWords(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
}
