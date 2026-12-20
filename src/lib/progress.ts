import { db } from '../db/db';
import type { LoggedSet } from '../db/types';
import { computeBests } from './calc/prs';

export interface Session {
  workoutId: string;
  date: number;
  e1rm: number;
  bestWeight: number;
  bestSet?: LoggedSet;
  volume: number;
  sets: LoggedSet[];
}

export async function exerciseSessions(exerciseId: string): Promise<Session[]> {
  const ws = await db.workouts.where('status').equals('finished').sortBy('startedAt');
  const out: Session[] = [];
  for (const w of ws) {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets).filter((s) => s.completed);
    if (!sets.length) continue;
    const b = computeBests(sets);
    const work = sets.filter((s) => s.type !== 'warmup');
    const bestSet = [...work].sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0];
    out.push({ workoutId: w.id, date: w.startedAt, e1rm: b.e1rm, bestWeight: b.weight, bestSet, volume: work.reduce((a, s) => a + (s.weightKg ?? 0) * (s.reps ?? 0), 0), sets });
  }
  return out;
}

/** Exercises you have logged, most recent first. */
export async function loggedExercises(): Promise<{ exerciseId: string; last: number; sessions: number }[]> {
  const ws = await db.workouts.where('status').equals('finished').toArray();
  const m = new Map<string, { last: number; sessions: number }>();
  for (const w of ws) {
    for (const id of new Set(w.exercises.map((e) => e.exerciseId))) {
      const cur = m.get(id) ?? { last: 0, sessions: 0 };
      m.set(id, { last: Math.max(cur.last, w.startedAt), sessions: cur.sessions + 1 });
    }
  }
  return [...m.entries()].map(([exerciseId, v]) => ({ exerciseId, ...v })).sort((a, b) => b.last - a.last);
}

/** Best e1RM per exercise within the last `days` days (for ranks). */
export async function bestE1rmSince(exerciseId: string, since: number): Promise<number> {
  const s = await exerciseSessions(exerciseId);
  return Math.max(0, ...s.filter((x) => x.date >= since).map((x) => x.e1rm));
}
