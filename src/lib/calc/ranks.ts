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

// ---------- Muscle-group ranks, divisions and score ----------

export type RankGroup = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'hinge';
export const RANK_GROUPS: RankGroup[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'hinge'];
export const RANK_GROUP_LABELS: Record<RankGroup, string> = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', arms: 'Arms', legs: 'Legs', hinge: 'Posterior chain',
};

/** Arms are judged against a barbell curl standard (1RM / BW). */
export const CURL_STANDARDS: Record<'male' | 'female', number[]> = {
  male: [0.3, 0.4, 0.5, 0.65, 0.8, 1.0],
  female: [0.15, 0.22, 0.3, 0.4, 0.5, 0.65],
};

/**
 * Exercises that count for each group, with a factor that converts that exercise's e1RM into the
 * group's reference lift (bench, row, press, curl, squat, deadlift). Dumbbell weights are per hand.
 */
export const GROUP_EXERCISES: Record<RankGroup, Record<string, number>> = {
  chest: {
    'bench-press-barbell': 1, 'incline-bench-press-barbell': 1.15, 'decline-bench-press-barbell': 0.95, 'smith-machine-bench-press': 1.05,
    'bench-press-dumbbell': 2.4, 'incline-bench-press-dumbbell': 2.7, 'chest-press-machine': 1.0, 'close-grip-bench-press': 1.1,
  },
  back: {
    'bent-over-row-barbell': 1, 'pendlay-row': 1.05, 't-bar-row': 1.0, 'seated-cable-row': 0.95, 'seated-row-machine': 0.95,
    'lat-pulldown-cable': 0.95, 'dumbbell-row': 1.9, 'chest-supported-row-dumbbell': 2.3,
  },
  shoulders: {
    'overhead-press-barbell': 1, 'seated-overhead-press-barbell': 1.0, 'push-press': 0.8, 'shoulder-press-dumbbell': 2.4,
    'arnold-press': 2.7, 'shoulder-press-machine': 0.95, 'landmine-press': 1.0,
  },
  arms: {
    'bicep-curl-ez-bar': 1, 'bicep-curl-dumbbell': 2.2, 'hammer-curl': 2.0, 'preacher-curl': 1.15, 'cable-curl': 1.0,
    'skull-crusher': 1.1, 'close-grip-bench-press': 0.5,
  },
  legs: {
    'squat-barbell': 1, 'front-squat-barbell': 1.2, 'pause-squat': 1.1, 'box-squat': 1.05, 'smith-machine-squat': 1.0,
    'hack-squat-machine': 0.75, 'leg-press': 0.45, 'belt-squat': 0.9, 'goblet-squat': 2.0,
  },
  hinge: {
    'deadlift-barbell': 1, 'sumo-deadlift': 1.0, 'trap-bar-deadlift': 0.95, 'romanian-deadlift-barbell': 1.25,
    'stiff-leg-deadlift': 1.25, 'rack-pull': 0.8, 'hip-thrust-barbell': 0.7, 'romanian-deadlift-dumbbell': 2.6,
  },
};

const GROUP_REF: Record<Exclude<RankGroup, 'arms'>, RankLift> = { chest: 'bench', back: 'row', shoulders: 'ohp', legs: 'squat', hinge: 'deadlift' };

export interface GroupRank extends Omit<LiftRank, 'lift'> {
  group: RankGroup;
  /** Equivalent reference-lift 1RM (kg). */
  equivKg: number;
  /** The exercise that gave the best result, and its own e1RM. */
  fromExerciseId: string;
  fromE1rmKg: number;
}

export function rankGroup(group: RankGroup, best: { exerciseId: string; e1rmKg: number }, bodyWeightKg: number, sex: 'male' | 'female'): GroupRank {
  const factor = GROUP_EXERCISES[group][best.exerciseId] ?? 1;
  const equivKg = best.e1rmKg * factor;
  const thresholds = group === 'arms' ? CURL_STANDARDS[sex] : STANDARDS[sex][GROUP_REF[group]];
  const r = rankAgainst(thresholds, equivKg, bodyWeightKg);
  // Show "kg to go" in the exercise the user actually did.
  const nextTargetKg = r.nextTargetKg !== undefined ? r.nextTargetKg / factor : undefined;
  return { ...r, nextTargetKg, group, equivKg, fromExerciseId: best.exerciseId, fromE1rmKg: best.e1rmKg };
}

function rankAgainst(thresholds: number[], oneRmKg: number, bodyWeightKg: number): Omit<LiftRank, 'lift'> {
  const ratio = bodyWeightKg > 0 ? oneRmKg / bodyWeightKg : 0;
  let tierIndex = 0;
  for (let i = 0; i < thresholds.length; i++) if (ratio >= thresholds[i] - 1e-9) tierIndex = i + 1;
  const top = tierIndex >= TIERS.length - 1;
  const lo = tierIndex === 0 ? 0 : thresholds[tierIndex - 1];
  const progress = top ? 1 : Math.min(1, Math.max(0, (ratio - lo) / (thresholds[tierIndex] - lo)));
  const nextTier = top ? undefined : TIERS[tierIndex + 1];
  return { ratio, tierIndex, tier: TIERS[tierIndex], progress, score: tierIndex + (top ? 0 : progress), nextTier, nextTargetKg: nextTier ? thresholds[tierIndex] * bodyWeightKg : undefined };
}

export const DIVISIONS = ['III', 'II', 'I'] as const;

/** Each tier below Apex has three divisions: III (entry), II, I (top). */
export function division(score: number): { tierIndex: number; tier: Tier; division?: (typeof DIVISIONS)[number]; label: string; step: number } {
  const tierIndex = Math.min(TIERS.length - 1, Math.max(0, Math.floor(score + 1e-9)));
  if (tierIndex === TIERS.length - 1) return { tierIndex, tier: 'Apex', label: 'Apex', step: tierIndex * 3 };
  const d = Math.min(2, Math.floor((score - tierIndex) * 3 + 1e-9));
  return { tierIndex, tier: TIERS[tierIndex], division: DIVISIONS[d], label: `${TIERS[tierIndex]} ${DIVISIONS[d]}`, step: tierIndex * 3 + d };
}

/** Ascend Score: 0 at nothing, 1000 at Apex. */
export function strengthScore(score: number): number {
  return Math.round(Math.min(1, Math.max(0, score / (TIERS.length - 1))) * 1000);
}
