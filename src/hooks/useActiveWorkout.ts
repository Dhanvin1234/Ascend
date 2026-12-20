import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Workout } from '../db/types';

/** undefined while loading, null when none. */
export function useActiveWorkout(): Workout | null | undefined {
  return useLiveQuery(async () => (await db.workouts.where('status').equals('active').first()) ?? null, []);
}
