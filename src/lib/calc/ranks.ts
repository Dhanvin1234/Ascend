import type { RankLift } from '../../db/types';

export const TIERS = ['Foothill', 'Trail', 'Ridge', 'Crag', 'Peak', 'Summit', 'Apex'] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_COLORS: Record<Tier, string> = {
  Foothill: '#8B8F98',
  Trail: '#B07A4A',
  Ridge: '#C9CED6',
  Crag: '#E7B93E',
  Peak: '#4FD1C5',
  Summit: '#7C9CFF',
  Apex: '#C6F432',
};

export const RANK_LIFT_LABELS: Record<RankLift, string> = {
  squat: 'Back squat',
  bench: 'Bench press',
  deadlift: 'Deadlift',
  ohp: 'Overhead press',
  row: 'Barbell row',
};

export const RANK_LIFT_EXERCISE: Record<RankLift, string> = {
  squat: 'squat-barbell',
  bench: 'bench-press-barbell',
  deadlift: 'deadlift-barbell',
  ohp: 'overhead-press-barbell',
  row: 'bent-over-row-barbell',
};

/** 1RM / bodyweight needed to reach Trail..Apex (Foothill is below Trail). */
export const STANDARDS: Record<'male' | 'female', Record<RankLift, number[]>> = {
  male: {
    squat: [0.75, 1.0, 1.25, 1.5, 2.0, 2.5],
    bench: [0.5, 0.75, 1.0, 1.25, 1.5, 2.0],
    deadlift: [1.0, 1.25, 1.5, 2.0, 2.5, 3.0],
    ohp: [0.35, 0.5, 0.65, 0.8, 1.0, 1.3],
    row: [0.5, 0.65, 0.8, 1.0, 1.25, 1.55],
  },
  female: {
    squat: [0.5, 0.75, 1.0, 1.25, 1.5, 2.0],
    bench: [0.3, 0.5, 0.65, 0.8, 1.0, 1.3],
    deadlift: [0.6, 0.9, 1.15, 1.5, 1.9, 2.4],
    ohp: [0.2, 0.3, 0.4, 0.55, 0.7, 0.9],
    row: [0.3, 0.4, 0.55, 0.7, 0.85, 1.1],
  },
};

export interface LiftRank {
  lift: RankLift;
  ratio: number;
  tierIndex: number; // 0..6
  tier: Tier;
  /** 0..1 progress to next tier (1 at Apex). */
  progress: number;
  /** Continuous score: tierIndex + progress (0..7). */
  score: number;
  nextTier?: Tier;
  /** 1RM (kg) needed for the next tier. */
  nextTargetKg?: number;
}

export function rankLift(lift: RankLift, oneRmKg: number, bodyWeightKg: number, sex: 'male' | 'female'): LiftRank {
  const thresholds = STANDARDS[sex][lift];
  const ratio = bodyWeightKg > 0 ? oneRmKg / bodyWeightKg : 0;
  let tierIndex = 0;
  for (let i = 0; i < thresholds.length; i++) if (ratio >= thresholds[i] - 1e-9) tierIndex = i + 1;
  let progress: number;
  if (tierIndex >= TIERS.length - 1) {
    progress = 1;
  } else {
    const lo = tierIndex === 0 ? 0 : thresholds[tierIndex - 1];
    const hi = thresholds[tierIndex];
    progress = Math.min(1, Math.max(0, (ratio - lo) / (hi - lo)));
  }
  const nextTier = tierIndex < TIERS.length - 1 ? TIERS[tierIndex + 1] : undefined;
  return {
    lift,
    ratio,
    tierIndex,
    tier: TIERS[tierIndex],
    progress,
    score: tierIndex + (tierIndex >= TIERS.length - 1 ? 0 : progress),
    nextTier,
    nextTargetKg: nextTier ? thresholds[tierIndex] * bodyWeightKg : undefined,
  };
}

export interface OverallRank {
  tier: Tier;
  tierIndex: number;
  progress: number;
  score: number;
  lifts: number;
}

/** Overall rank = average continuous score across ranked lifts. */
export function overallRank(ranks: LiftRank[]): OverallRank | undefined {
  if (ranks.length === 0) return undefined;
  const avg = ranks.reduce((a, r) => a + r.score, 0) / ranks.length;
  const tierIndex = Math.min(TIERS.length - 1, Math.floor(avg + 1e-9));
  return {
    tier: TIERS[tierIndex],
    tierIndex,
    progress: tierIndex >= TIERS.length - 1 ? 1 : avg - tierIndex,
    score: avg,
    lifts: ranks.length,
  };
}
