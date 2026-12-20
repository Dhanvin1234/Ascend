import { db } from '../db/db';
import type { Exercise, LoggedSet, PersonalRecord, Routine, SetType, Workout, WorkoutExercise } from '../db/types';
import { uid } from './id';
import { computeBests, detectPrs, EMPTY_BESTS, type Bests, type PrHit } from './calc/prs';

export async function getActiveWorkout(): Promise<Workout | undefined> {
  return db.workouts.where('status').equals('active').first();
}

function defaultName(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Night workout';
  if (h < 12) return 'Morning workout';
  if (h < 17) return 'Afternoon workout';
  return 'Evening workout';
}

export function newSet(type: SetType = 'normal', p: Partial<LoggedSet> = {}): LoggedSet {
  return { id: uid(), type, completed: false, ...p };
}

export async function startWorkout(routine?: Routine): Promise<Workout> {
  const existing = await getActiveWorkout();
  if (existing) return existing;
  const settings = await db.settings.get('settings');
  const w: Workout = {
    id: uid(),
    name: routine?.name ?? defaultName(),
    status: 'active',
    routineId: routine?.id,
    startedAt: Date.now(),
    notes: '',
    exercises: (routine?.exercises ?? []).map((re) => ({
      id: uid(),
      exerciseId: re.exerciseId,
      notes: re.notes ?? '',
      restSec: re.restSec ?? settings?.defaultRestSec ?? 120,
      sets: re.sets.map((s) => newSet(s.type, { weightKg: s.targetWeightKg, targetReps: s.targetReps })),
    })),
  };
  await db.workouts.put(w);
  return w;
}

/** Apply a mutation to the active workout and persist immediately. */
export async function mutate(id: string, fn: (w: Workout) => void): Promise<Workout | undefined> {
  return db.transaction('rw', db.workouts, async () => {
    const w = await db.workouts.get(id);
    if (!w) return undefined;
    fn(w);
    await db.workouts.put(w);
    return w;
  });
}

export async function addExercises(workoutId: string, exercises: Exercise[]) {
  const settings = await db.settings.get('settings');
  const prevs = await Promise.all(exercises.map((e) => previousSets(e.id, workoutId)));
  await mutate(workoutId, (w) => {
    exercises.forEach((e, i) => {
      const prev = prevs[i];
      const count = Math.max(1, Math.min(prev?.length ?? 3, 6)) || 3;
      w.exercises.push({
        id: uid(),
        exerciseId: e.id,
        notes: '',
        restSec: settings?.defaultRestSec ?? 120,
        sets: Array.from({ length: prev?.length ? count : 3 }, (_, k) => newSet(prev?.[k]?.type === 'warmup' ? 'warmup' : 'normal')),
      });
    });
  });
}

/** Sets from the most recent finished workout containing the exercise. */
export async function previousSets(exerciseId: string, excludeWorkoutId?: string): Promise<LoggedSet[] | undefined> {
  const ws = await db.workouts.orderBy('startedAt').reverse().filter((w) => w.status === 'finished' && w.id !== excludeWorkoutId).toArray();
  for (const w of ws) {
    const we = w.exercises.find((x) => x.exerciseId === exerciseId && x.sets.some((s) => s.completed));
    if (we) return we.sets.filter((s) => s.completed);
  }
  return undefined;
}

/** Bests for an exercise from finished workouts other than `excludeWorkoutId`, plus whether any history exists. */
export async function historyBests(exerciseId: string, excludeWorkoutId?: string, before?: number): Promise<{ bests: Bests; hasHistory: boolean }> {
  const ws = await db.workouts.where('status').equals('finished').toArray();
  const sets: LoggedSet[] = [];
  for (const w of ws) {
    if (w.id === excludeWorkoutId) continue;
    if (before !== undefined && w.startedAt >= before) continue;
    for (const we of w.exercises) if (we.exerciseId === exerciseId) sets.push(...we.sets);
  }
  const hasHistory = sets.some((s) => s.completed && s.type !== 'warmup');
  return { bests: hasHistory ? computeBests(sets) : EMPTY_BESTS, hasHistory };
}

function mergeBests(a: Bests, b: Bests): Bests {
  return { e1rm: Math.max(a.e1rm, b.e1rm), weight: Math.max(a.weight, b.weight), reps: Math.max(a.reps, b.reps), volume: Math.max(a.volume, b.volume) };
}

/**
 * Called when a set is ticked. Compares the set to history and earlier sets of this exercise in
 * this workout; stores PR rows for the set and returns the hits for the celebration.
 */
export async function checkSetForPrs(w: Workout, we: WorkoutExercise, set: LoggedSet): Promise<PrHit[]> {
  const { bests, hasHistory } = await historyBests(we.exerciseId, w.id);
  const earlier: LoggedSet[] = [];
  for (const x of w.exercises) {
    if (x.exerciseId !== we.exerciseId) continue;
    for (const s of x.sets) {
      if (s.id === set.id) break;
      earlier.push(s);
    }
  }
  const prior = mergeBests(bests, computeBests(earlier));
  const hits = detectPrs(set, prior, hasHistory);
  await db.personalRecords.where('workoutId').equals(w.id).filter((p) => p.setId === set.id).delete();
  if (hits.length) {
    await db.personalRecords.bulkPut(hits.map((h): PersonalRecord => ({
      id: uid(), exerciseId: we.exerciseId, workoutId: w.id, setId: set.id, achievedAt: set.completedAt ?? Date.now(),
      type: h.type, value: h.value, previous: h.previous,
    })));
  }
  return hits;
}

/** Recompute all PR rows for a workout (after finishing or editing). */
export async function recomputePrs(workoutId: string) {
  const w = await db.workouts.get(workoutId);
  await db.personalRecords.where('workoutId').equals(workoutId).delete();
  if (!w || w.status !== 'finished') return;
  const rows: PersonalRecord[] = [];
  const byEx = new Map<string, LoggedSet[]>();
  for (const we of w.exercises) {
    const list = byEx.get(we.exerciseId) ?? [];
    list.push(...we.sets);
    byEx.set(we.exerciseId, list);
  }
  for (const [exerciseId, sets] of byEx) {
    const { bests, hasHistory } = await historyBests(exerciseId, w.id, w.startedAt);
    let prior = bests;
    for (const s of sets) {
      for (const h of detectPrs(s, prior, hasHistory)) {
        rows.push({ id: uid(), exerciseId, workoutId, setId: s.id, achievedAt: s.completedAt ?? w.startedAt, type: h.type, value: h.value, previous: h.previous });
      }
      prior = mergeBests(prior, computeBests([s]));
    }
  }
  await db.personalRecords.bulkPut(rows);
}

export async function finishWorkout(id: string): Promise<Workout | undefined> {
  const w = await mutate(id, (w) => {
    w.status = 'finished';
    w.endedAt = Date.now();
    w.restTimer = undefined;
    // Drop sets that were never completed and exercises left empty.
    for (const we of w.exercises) we.sets = we.sets.filter((s) => s.completed);
    w.exercises = w.exercises.filter((we) => we.sets.length > 0);
  });
  if (w) {
    await recomputePrs(w.id);
    await syncRoutineTargets(w);
  }
  return w;
}

/**
 * After a workout started from a routine, copy the weight and reps you actually did back into the
 * routine, so next time (and the week plan) shows your current numbers.
 */
export async function syncRoutineTargets(w: Workout) {
  if (!w.routineId) return;
  const r = await db.routines.get(w.routineId);
  if (!r) return;
  const used = new Set<number>();
  for (const we of w.exercises) {
    const idx = r.exercises.findIndex((re, i) => !used.has(i) && re.exerciseId === we.exerciseId);
    if (idx < 0) continue;
    used.add(idx);
    const re = r.exercises[idx];
    for (const warm of [true, false]) {
      const done = we.sets.filter((s) => s.completed && (s.type === 'warmup') === warm);
      const targets = re.sets.filter((s) => (s.type === 'warmup') === warm);
      targets.forEach((t, k) => {
        const d = done[k];
        if (!d) return;
        if (d.weightKg !== undefined) t.targetWeightKg = d.weightKg;
        if (d.reps !== undefined) t.targetReps = d.reps;
      });
    }
  }
  await db.routines.put(r);
}

export async function discardWorkout(id: string) {
  await db.transaction('rw', db.workouts, db.personalRecords, async () => {
    await db.workouts.delete(id);
    await db.personalRecords.where('workoutId').equals(id).delete();
  });
}

export async function deleteWorkout(id: string) {
  await discardWorkout(id);
}

/** Recompute PR rows for every finished workout in date order (after edits/deletes/imports). */
export async function recomputeAllPrs() {
  const ws = await db.workouts.where('status').equals('finished').sortBy('startedAt');
  for (const w of ws) await recomputePrs(w.id);
}
