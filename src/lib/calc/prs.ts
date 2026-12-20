import type { LoggedSet, PrType } from '../../db/types';
import { estimate1RM } from './oneRm';

export interface Bests {
  e1rm: number;
  weight: number;
  reps: number;
  volume: number;
}

export const EMPTY_BESTS: Bests = { e1rm: 0, weight: 0, reps: 0, volume: 0 };

export function isWorkSet(s: LoggedSet): boolean {
  return s.type !== 'warmup' && s.completed;
}

export function setMetrics(s: Pick<LoggedSet, 'weightKg' | 'reps' | 'rpe'>): Bests {
  const w = s.weightKg ?? 0;
  const r = s.reps ?? 0;
  return {
    e1rm: estimate1RM(w, r, s.rpe) ?? 0,
    weight: r > 0 ? w : 0,
    reps: r,
    volume: w * r,
  };
}

/** Best values across a list of sets (warm-ups and incomplete sets ignored). */
export function computeBests(sets: LoggedSet[]): Bests {
  const b = { ...EMPTY_BESTS };
  for (const s of sets) {
    if (!isWorkSet(s)) continue;
    const m = setMetrics(s);
    b.e1rm = Math.max(b.e1rm, m.e1rm);
    b.weight = Math.max(b.weight, m.weight);
    b.reps = Math.max(b.reps, m.reps);
    b.volume = Math.max(b.volume, m.volume);
  }
  return b;
}

export interface PrHit {
  type: PrType;
  value: number;
  previous: number;
}

/**
 * Records the set beats. `previous` are bests from earlier sets (history plus earlier sets this
 * workout). When `hasHistory` is false, this is the first time the exercise is logged, which only
 * sets a baseline and never celebrates.
 */
export function detectPrs(set: LoggedSet, previous: Bests, hasHistory: boolean): PrHit[] {
  if (!hasHistory || !isWorkSet(set)) return [];
  const m = setMetrics(set);
  const hits: PrHit[] = [];
  const EPS = 1e-6;
  // Bodyweight-only sets (no weight) only compete on reps.
  const weighted = (set.weightKg ?? 0) > 0;
  if (weighted) {
    if (m.e1rm > previous.e1rm + EPS) hits.push({ type: 'e1rm', value: m.e1rm, previous: previous.e1rm });
    if (m.weight > previous.weight + EPS) hits.push({ type: 'weight', value: m.weight, previous: previous.weight });
    if (m.volume > previous.volume + EPS) hits.push({ type: 'volume', value: m.volume, previous: previous.volume });
  } else if (m.reps > previous.reps) {
    hits.push({ type: 'reps', value: m.reps, previous: previous.reps });
  }
  return hits;
}

export const PR_LABELS: Record<PrType, string> = {
  e1rm: 'Est. 1RM',
  weight: 'Heaviest weight',
  reps: 'Most reps',
  volume: 'Best set volume',
};
