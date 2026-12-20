/**
 * Estimated one-rep max (Epley), counting reps in reserve from RPE.
 * e1RM = w * (1 + (reps + (10 - rpe)) / 30). One rep at RPE 10 (or no RPE) returns w.
 * Returns undefined for sets that cannot give a sensible estimate.
 */
export const MAX_REPS_FOR_E1RM = 12;

export function estimate1RM(weight: number, reps: number, rpe?: number): number | undefined {
  if (!(weight > 0) || !(reps >= 1) || reps > MAX_REPS_FOR_E1RM) return undefined;
  const rir = rpe !== undefined && rpe >= 5 && rpe <= 10 ? 10 - rpe : 0;
  const effectiveReps = reps + rir;
  if (effectiveReps <= 1) return weight;
  return weight * (1 + effectiveReps / 30);
}

/** Weight you could lift for `reps` given a 1RM (inverse Epley). */
export function weightForReps(oneRm: number, reps: number): number {
  if (reps <= 1) return oneRm;
  return oneRm / (1 + reps / 30);
}

/** Percentage table for the 1RM calculator. */
export function repTable(oneRm: number): { reps: number; weight: number; pct: number }[] {
  return [1, 2, 3, 4, 5, 6, 8, 10, 12].map((reps) => {
    const weight = weightForReps(oneRm, reps);
    return { reps, weight, pct: Math.round((weight / oneRm) * 100) };
  });
}
