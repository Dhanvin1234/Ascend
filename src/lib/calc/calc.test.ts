import { describe, expect, it } from 'vitest';
import { estimate1RM, repTable, weightForReps } from './oneRm';
import { calculatePlates, roundToLoadable } from './plates';
import { warmupSets } from './warmup';
import { computeBests, detectPrs, EMPTY_BESTS } from './prs';
import { overallRank, rankLift } from './ranks';
import { weeklyStreak } from './dates';
import { fromDisplay, kgToLb, toDisplay } from './units';
import type { LoggedSet } from '../../db/types';

const set = (p: Partial<LoggedSet>): LoggedSet => ({ id: Math.random().toString(), type: 'normal', completed: true, ...p });

describe('estimate1RM', () => {
  it('returns the weight for a single at RPE 10', () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(100, 1, 10)).toBe(100);
  });
  it('applies Epley', () => {
    expect(estimate1RM(100, 5)).toBeCloseTo(116.667, 2);
    expect(estimate1RM(100, 10)).toBeCloseTo(133.333, 2);
  });
  it('adds reps in reserve from RPE', () => {
    // 5 reps @ RPE 8 = 7 effective reps
    expect(estimate1RM(100, 5, 8)).toBeCloseTo(100 * (1 + 7 / 30), 6);
    // single @ RPE 9 = 2 effective reps
    expect(estimate1RM(100, 1, 9)).toBeCloseTo(106.667, 2);
  });
  it('rejects invalid or high-rep sets', () => {
    expect(estimate1RM(0, 5)).toBeUndefined();
    expect(estimate1RM(100, 0)).toBeUndefined();
    expect(estimate1RM(100, 13)).toBeUndefined();
  });
  it('inverts with weightForReps', () => {
    const one = estimate1RM(80, 8)!;
    expect(weightForReps(one, 8)).toBeCloseTo(80, 6);
    expect(repTable(100)[0]).toEqual({ reps: 1, weight: 100, pct: 100 });
  });
});

describe('calculatePlates', () => {
  const kg = [25, 20, 15, 10, 5, 2.5, 1.25];
  it('loads 100 kg on a 20 kg bar', () => {
    const r = calculatePlates(100, 20, kg);
    expect(r.perSide).toEqual([25, 15]);
    expect(r.exact).toBe(true);
    expect(r.achieved).toBe(100);
  });
  it('handles small plates', () => {
    expect(calculatePlates(142.5, 20, kg).perSide).toEqual([25, 25, 10, 1.25]);
  });
  it('returns the bar alone at or below bar weight', () => {
    expect(calculatePlates(20, 20, kg)).toMatchObject({ perSide: [], achieved: 20, exact: true });
    expect(calculatePlates(15, 20, kg)).toMatchObject({ perSide: [], achieved: 20 });
  });
  it('reports the closest load below when not exact', () => {
    const r = calculatePlates(101, 20, kg);
    expect(r.achieved).toBe(100);
    expect(r.remainder).toBe(1);
    expect(r.exact).toBe(false);
  });
  it('works in pounds', () => {
    expect(calculatePlates(225, 45, [45, 35, 25, 10, 5, 2.5]).perSide).toEqual([45, 45]);
    expect(calculatePlates(315, 45, [45, 35, 25, 10, 5, 2.5]).perSide).toEqual([45, 45, 45]);
  });
  it('finds a solution greedy would miss', () => {
    // plates 15 and 10 only, need 20 per side: greedy takes 15 then fails; DP finds 10+10
    expect(calculatePlates(60, 20, [15, 10]).perSide).toEqual([10, 10]);
  });
  it('rounds down to loadable', () => {
    expect(roundToLoadable(63, 20, kg)).toBe(62.5);
  });
});

describe('warmupSets', () => {
  it('builds a ladder to 100 kg', () => {
    expect(warmupSets(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25])).toEqual([
      { weight: 20, reps: 10, pct: 0 },
      { weight: 40, reps: 5, pct: 40 },
      { weight: 60, reps: 3, pct: 60 },
      { weight: 80, reps: 2, pct: 80 },
    ]);
  });
  it('drops steps lighter than the bar', () => {
    const s = warmupSets(40, 20, [25, 20, 15, 10, 5, 2.5, 1.25]);
    expect(s.map((x) => x.weight)).toEqual([20, 22.5, 30]);
  });
  it('is empty when working weight is the bar', () => {
    expect(warmupSets(20, 20, [5])).toEqual([]);
  });
});

describe('PR detection', () => {
  const history = [set({ weightKg: 100, reps: 5 }), set({ weightKg: 90, reps: 8 }), set({ weightKg: 120, reps: 3, type: 'warmup' })];
  const bests = computeBests(history);
  it('ignores warm-ups and incomplete sets in bests', () => {
    expect(bests.weight).toBe(100);
    expect(bests.volume).toBe(720);
    expect(computeBests([set({ weightKg: 200, reps: 1, completed: false })])).toEqual(EMPTY_BESTS);
  });
  it('detects a heavier weight', () => {
    const hits = detectPrs(set({ weightKg: 102.5, reps: 5 }), bests, true).map((h) => h.type);
    expect(hits).toContain('weight');
    expect(hits).toContain('e1rm');
  });
  it('detects a volume PR without a weight PR', () => {
    const hits = detectPrs(set({ weightKg: 91, reps: 8 }), bests, true).map((h) => h.type);
    expect(hits).toEqual(['volume']);
  });
  it('does not fire on an equal set', () => {
    expect(detectPrs(set({ weightKg: 100, reps: 5 }), bests, true)).toEqual([]);
  });
  it('never fires the first time an exercise is logged', () => {
    expect(detectPrs(set({ weightKg: 300, reps: 5 }), EMPTY_BESTS, false)).toEqual([]);
  });
  it('never fires on warm-ups', () => {
    expect(detectPrs(set({ weightKg: 300, reps: 5, type: 'warmup' }), bests, true)).toEqual([]);
  });
  it('uses reps for bodyweight sets', () => {
    const bw = computeBests([set({ reps: 10 })]);
    expect(detectPrs(set({ reps: 12 }), bw, true)).toEqual([{ type: 'reps', value: 12, previous: 10 }]);
    expect(detectPrs(set({ reps: 9 }), bw, true)).toEqual([]);
  });
});

describe('strength ranks', () => {
  it('places bench presses at 80 kg body weight (male)', () => {
    const r = rankLift('bench', 100, 80, 'male'); // ratio 1.25 -> Peak threshold exactly
    expect(r.tier).toBe('Peak');
    const r2 = rankLift('bench', 90, 80, 'male'); // 1.125 between 1.0 and 1.25
    expect(r2.tier).toBe('Crag');
    expect(r2.progress).toBeCloseTo(0.5, 6);
    expect(r2.nextTier).toBe('Peak');
    expect(r2.nextTargetKg).toBeCloseTo(100, 6);
  });
  it('starts at Foothill with progress towards Trail', () => {
    const r = rankLift('squat', 30, 80, 'male'); // 0.375 of 0.75
    expect(r.tier).toBe('Foothill');
    expect(r.progress).toBeCloseTo(0.5, 6);
  });
  it('caps at Apex', () => {
    const r = rankLift('deadlift', 300, 80, 'male');
    expect(r.tier).toBe('Apex');
    expect(r.progress).toBe(1);
    expect(r.nextTier).toBeUndefined();
  });
  it('uses sex-specific standards', () => {
    expect(rankLift('bench', 40, 60, 'female').tier).toBe('Crag'); // 0.667 >= 0.65
    expect(rankLift('bench', 40, 60, 'male').tier).toBe('Trail');
  });
  it('averages into an overall rank', () => {
    const o = overallRank([rankLift('bench', 90, 80, 'male'), rankLift('squat', 30, 80, 'male')])!;
    // scores 3.5 and 0.5 -> 2.0 = Ridge, 0 progress
    expect(o.tier).toBe('Ridge');
    expect(o.progress).toBeCloseTo(0, 6);
    expect(overallRank([])).toBeUndefined();
  });
});

describe('weekly streak', () => {
  const day = 86400000;
  const now = new Date(2026, 11, 17, 12).getTime(); // Thursday
  it('counts consecutive weeks meeting the goal', () => {
    const times = [now, now - day, now - 7 * day, now - 8 * day, now - 14 * day, now - 15 * day];
    expect(weeklyStreak(times, 2, now)).toBe(3);
  });
  it('does not break on an unfinished current week', () => {
    const times = [now - 7 * day, now - 8 * day];
    expect(weeklyStreak(times, 2, now)).toBe(1);
  });
  it('breaks on a missed week', () => {
    const times = [now - 14 * day, now - 15 * day];
    expect(weeklyStreak(times, 2, now)).toBe(0);
  });
});

describe('units', () => {
  it('round-trips kg and lb', () => {
    expect(toDisplay(100, 'lb')).toBe(220.5);
    expect(fromDisplay(kgToLb(60), 'lb')).toBeCloseTo(60, 9);
    expect(toDisplay(fromDisplay(225, 'lb'), 'lb')).toBe(225);
  });
});

describe('group ranks and divisions', () => {
  it('converts dumbbell presses into bench equivalents', async () => {
    const { rankGroup } = await import('./ranks');
    const r = rankGroup('chest', { exerciseId: 'bench-press-dumbbell', e1rmKg: 37.5 }, 80, 'male'); // 37.5 × 2.4 = 90 kg bench
    expect(r.equivKg).toBeCloseTo(90, 6);
    expect(r.tier).toBe('Crag');
    expect(r.nextTargetKg).toBeCloseTo(100 / 2.4, 6); // in dumbbell kg
  });
  it('splits tiers into III / II / I', async () => {
    const { division } = await import('./ranks');
    expect(division(2.0).label).toBe('Ridge III');
    expect(division(2.4).label).toBe('Ridge II');
    expect(division(2.9).label).toBe('Ridge I');
    expect(division(6.0).label).toBe('Apex');
    expect(division(0).step).toBe(0);
    expect(division(5.99).step).toBe(17);
  });
  it('scores 0 to 1000', async () => {
    const { strengthScore } = await import('./ranks');
    expect(strengthScore(0)).toBe(0);
    expect(strengthScore(3)).toBe(500);
    expect(strengthScore(9)).toBe(1000);
  });
});
