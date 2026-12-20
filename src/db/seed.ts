import { BUILT_IN_EXERCISES } from '../data/exercises';
import { STARTER_FOLDERS, STARTER_ROUTINES } from '../data/programs';
import { db, DEFAULT_SETTINGS } from './db';

const SEED_KEY = 'seedVersion';
const SEED_VERSION = 1;

/** Idempotent: refreshes built-in exercises and settings defaults; adds starter programs once. */
export async function seed(): Promise<void> {
  await db.transaction('rw', [db.exercises, db.settings, db.meta, db.routines, db.folders], async () => {
    await db.exercises.bulkPut(BUILT_IN_EXERCISES);
    const s = await db.settings.get('settings');
    await db.settings.put({ ...DEFAULT_SETTINGS, ...(s ?? {}) });
    const meta = await db.meta.get(SEED_KEY);
    if (!meta) {
      await db.folders.bulkPut(STARTER_FOLDERS);
      await db.routines.bulkPut(STARTER_ROUTINES);
      await db.meta.put({ key: SEED_KEY, value: SEED_VERSION });
    }
  });
}
