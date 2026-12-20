import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { RankLift } from '../db/types';
import { exerciseSessions } from '../lib/progress';
import {
  GROUP_EXERCISES, RANK_GROUPS, overallRank, rankGroup, rankLift, RANK_LIFT_EXERCISE,
  type GroupRank, type LiftRank, type OverallRank, type RankGroup,
} from '../lib/calc/ranks';

export interface RankState {
  sex?: 'male' | 'female';
  bodyWeightKg?: number;
  lifts: (LiftRank & { oneRmKg: number })[];
  missing: RankLift[];
  groups: GroupRank[];
  missingGroups: RankGroup[];
  /** Overall rank: average of the muscle-group ranks. */
  overall?: OverallRank;
}

const WINDOW_DAYS = 90;

export function useRanks(): RankState | undefined {
  return useLiveQuery(async () => {
    const settings = await db.settings.get('settings');
    const bw = await db.bodyWeights.orderBy('date').last();
    const since = Date.now() - WINDOW_DAYS * 86400000;
    const bestCache = new Map<string, number>();
    const best = async (exId: string) => {
      if (!bestCache.has(exId)) {
        const s = await exerciseSessions(exId);
        bestCache.set(exId, Math.max(0, ...s.filter((x) => x.date >= since).map((x) => x.e1rm ?? 0)));
      }
      return bestCache.get(exId)!;
    };
    const ready = !!(settings?.sex && bw);
    const lifts: RankState['lifts'] = [];
    const missing: RankLift[] = [];
    for (const [lift, exId] of Object.entries(RANK_LIFT_EXERCISE) as [RankLift, string][]) {
      const b = await best(exId);
      if (b > 0 && ready) lifts.push({ ...rankLift(lift, b, bw!.weightKg, settings!.sex!), oneRmKg: b });
      else missing.push(lift);
    }
    const groups: GroupRank[] = [];
    const missingGroups: RankGroup[] = [];
    for (const g of RANK_GROUPS) {
      let top: GroupRank | undefined;
      if (ready) {
        for (const exId of Object.keys(GROUP_EXERCISES[g])) {
          const b = await best(exId);
          if (b <= 0) continue;
          const r = rankGroup(g, { exerciseId: exId, e1rmKg: b }, bw!.weightKg, settings!.sex!);
          if (!top || r.score > top.score) top = r;
        }
      }
      if (top) groups.push(top); else missingGroups.push(g);
    }
    return { sex: settings?.sex, bodyWeightKg: bw?.weightKg, lifts, missing, groups, missingGroups, overall: overallRank(groups as unknown as LiftRank[]) };
  }, []);
}
