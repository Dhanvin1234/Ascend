import type { Exercise, Muscle, Workout } from '../../db/types';

/** Hard sets per muscle: 1 for primary, 0.5 for each secondary. */
export function setsPerMuscle(workouts: Workout[], exercises: Map<string, Exercise>): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {};
  for (const w of workouts) {
    for (const we of w.exercises) {
      const ex = exercises.get(we.exerciseId);
      if (!ex) continue;
      const hard = we.sets.filter((s) => s.completed && s.type !== 'warmup').length;
      if (!hard) continue;
      out[ex.primaryMuscle] = (out[ex.primaryMuscle] ?? 0) + hard;
      for (const m of ex.secondaryMuscles) out[m] = (out[m] ?? 0) + hard * 0.5;
    }
  }
  return out;
}

/** 0 = none, 1 = 1-3 sets, 2 = 4-9, 3 = 10+ */
export function heatLevel(sets: number | undefined): 0 | 1 | 2 | 3 {
  if (!sets || sets <= 0) return 0;
  if (sets < 4) return 1;
  if (sets < 10) return 2;
  return 3;
}

export function workoutVolumeKg(w: Workout): number {
  let v = 0;
  for (const we of w.exercises)
    for (const s of we.sets) if (s.completed && s.type !== 'warmup') v += (s.weightKg ?? 0) * (s.reps ?? 0);
  return v;
}

export function completedSetCount(w: Workout): number {
  return w.exercises.reduce((a, we) => a + we.sets.filter((s) => s.completed).length, 0);
}
