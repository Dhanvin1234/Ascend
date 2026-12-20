import { BUILT_IN_EXERCISES } from '../data/exercises';
import { STARTER_FOLDERS, STARTER_ROUTINES } from '../data/programs';
import { db, DEFAULT_SETTINGS } from './db';

const SEED_KEY = 'seedVersion';
const SEED_VERSION = 2;
/** Seed version in which each starter folder first shipped (missing = 1). */
const NEW_SINCE: Record<string, number> = { 'starter-arnold': 2, 'starter-batman': 2 };
const since = (folderId = '') => NEW_SINCE[folderId] ?? 1;

/** Idempotent: refreshes built-in exercises and settings defaults; adds starter programs once. */
export async function seed(): Promise<void> {
  await db.transaction('rw', [db.exercises, db.settings, db.meta, db.routines, db.folders], async () => {
    await db.exercises.bulkPut(BUILT_IN_EXERCISES);
    const s = await db.settings.get('settings');
    await db.settings.put({ ...DEFAULT_SETTINGS, ...(s ?? {}) });
    const meta = await db.meta.get(SEED_KEY);
    const have = (meta?.value as number | undefined) ?? 0;
    if (have < SEED_VERSION) {
      // Add only the starter folders/routines this device hasn't had yet; never overwrite the user's edits.
      const folderIds = new Set(await db.folders.toCollection().primaryKeys());
      const routineIds = new Set(await db.routines.toCollection().primaryKeys());
      const newFolders = STARTER_FOLDERS.filter((f) => !folderIds.has(f.id) && (have === 0 || since(f.id) > have));
      const newRoutines = STARTER_ROUTINES.filter((r) => !routineIds.has(r.id) && (have === 0 || since(r.folderId) > have));
      const maxOrder = Math.max(-1, ...(await db.routines.toArray()).map((r) => r.order));
      await db.folders.bulkPut(newFolders);
      await db.routines.bulkPut(newRoutines.map((r, i) => (have === 0 ? r : { ...r, order: maxOrder + 1 + i })));
      await db.meta.put({ key: SEED_KEY, value: SEED_VERSION });
    }
  });
}
