import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { RankLift } from '../db/types';
import { exerciseSessions } from '../lib/progress';
import { overallRank, rankLift, RANK_LIFT_EXERCISE, type LiftRank, type OverallRank } from '../lib/calc/ranks';

export interface RankState {
  sex?: 'male' | 'female';
  bodyWeightKg?: number;
  lifts: (LiftRank & { oneRmKg: number })[];
  missing: RankLift[];
  overall?: OverallRank;
}

const WINDOW_DAYS = 90;

export function useRanks(): RankState | undefined {
  return useLiveQuery(async () => {
    const settings = await db.settings.get('settings');
    const bw = await db.bodyWeights.orderBy('date').last();
    const since = Date.now() - WINDOW_DAYS * 86400000;
    const lifts: RankState['lifts'] = [];
    const missing: RankLift[] = [];
    for (const [lift, exId] of Object.entries(RANK_LIFT_EXERCISE) as [RankLift, string][]) {
      const s = await exerciseSessions(exId);
      const best = Math.max(0, ...s.filter((x) => x.date >= since).map((x) => x.e1rm));
      if (best > 0 && settings?.sex && bw) lifts.push({ ...rankLift(lift, best, bw.weightKg, settings.sex), oneRmKg: best });
      else missing.push(lift);
    }
    return { sex: settings?.sex, bodyWeightKg: bw?.weightKg, lifts, missing, overall: overallRank(lifts) };
  }, []);
}
