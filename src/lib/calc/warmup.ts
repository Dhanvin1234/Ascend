import { roundToLoadable } from './plates';

export interface WarmupSet {
  weight: number;
  reps: number;
  pct: number; // 0 for empty bar
}

const SCHEME: { pct: number; reps: number }[] = [
  { pct: 0.4, reps: 5 },
  { pct: 0.6, reps: 3 },
  { pct: 0.8, reps: 2 },
];

/** Warm-up ladder towards a working weight: bar x10, 40% x5, 60% x3, 80% x2. */
export function warmupSets(working: number, bar: number, plates: number[]): WarmupSet[] {
  if (!(working > bar)) return [];
  const sets: WarmupSet[] = [{ weight: bar, reps: 10, pct: 0 }];
  for (const { pct, reps } of SCHEME) {
    const w = roundToLoadable(working * pct, bar, plates);
    if (w <= bar || w >= working) continue;
    if (sets.some((s) => Math.abs(s.weight - w) < 1e-6)) continue;
    sets.push({ weight: w, reps, pct: Math.round(pct * 100) });
  }
  return sets;
}
