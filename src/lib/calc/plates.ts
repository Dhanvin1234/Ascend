export interface PlateResult {
  perSide: number[];       // plates on ONE side, heaviest first
  achieved: number;        // total weight actually loaded
  remainder: number;       // target - achieved (>= 0)
  exact: boolean;
}

const EPS = 1e-6;

/**
 * Plates per side for a target total weight. Plates are assumed available in pairs
 * (unlimited count). Greedy works for standard denominations; we additionally verify
 * with a small DP so odd plate sets still find the best load <= target.
 */
export function calculatePlates(target: number, bar: number, plates: number[]): PlateResult {
  const sorted = [...new Set(plates.filter((p) => p > 0))].sort((a, b) => b - a);
  if (target <= bar + EPS || sorted.length === 0) {
    const achieved = bar;
    return { perSide: [], achieved, remainder: Math.max(0, target - bar), exact: Math.abs(target - bar) < EPS };
  }
  const perSideTarget = (target - bar) / 2;
  // Work in hundredths to avoid float issues.
  const scale = 100;
  const t = Math.round(perSideTarget * scale);
  const ps = sorted.map((p) => Math.round(p * scale));
  // DP over reachable sums, keeping the solution with fewest plates.
  const best: (number[] | null)[] = new Array(t + 1).fill(null);
  best[0] = [];
  for (let s = 1; s <= t; s++) {
    for (const p of ps) {
      if (p <= s && best[s - p]) {
        const cand = [...best[s - p]!, p];
        if (!best[s] || cand.length < best[s]!.length) best[s] = cand;
      }
    }
  }
  let s = t;
  while (s > 0 && !best[s]) s--;
  const perSide = best[s]!.map((p) => p / scale).sort((a, b) => b - a);
  const achieved = bar + 2 * (s / scale);
  const remainder = Math.max(0, Math.round((target - achieved) * 100) / 100);
  return { perSide, achieved, remainder, exact: remainder < 0.005 };
}

/** Smallest increment you can add to a bar (2x the lightest plate). */
export function smallestIncrement(plates: number[]): number {
  const min = Math.min(...plates.filter((p) => p > 0));
  return Number.isFinite(min) ? min * 2 : 0;
}

/** Round DOWN to a loadable weight. */
export function roundToLoadable(weight: number, bar: number, plates: number[]): number {
  return calculatePlates(weight, bar, plates).achieved;
}
