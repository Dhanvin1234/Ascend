import { db, DEFAULT_SETTINGS, SCHEMA_VERSION } from '../db/db';
import type { BodyWeight, Exercise, Folder, PersonalRecord, Routine, Settings, Workout } from '../db/types';
import { recomputeAllPrs } from './workout';

export interface Backup {
  app: 'ascend';
  schemaVersion: number;
  exportedAt: string;
  tables: {
    exercises: Exercise[]; // custom only
    routines: Routine[];
    folders: Folder[];
    workouts: Workout[];
    bodyWeights: BodyWeight[];
    personalRecords: PersonalRecord[];
    settings: Settings[];
  };
}

export async function exportData(): Promise<Backup> {
  return {
    app: 'ascend',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {
      exercises: (await db.exercises.toArray()).filter((e) => e.isCustom),
      routines: await db.routines.toArray(),
      folders: await db.folders.toArray(),
      workouts: await db.workouts.toArray(),
      bodyWeights: await db.bodyWeights.toArray(),
      personalRecords: await db.personalRecords.toArray(),
      settings: await db.settings.toArray(),
    },
  };
}

export function backupFileName(d = new Date()): string {
  return `potty-off-backup-${d.toISOString().slice(0, 10)}.json`;
}

export async function downloadBackup(): Promise<void> {
  const data = await exportData();
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const name = backupFileName();
  const file = new File([blob], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  // On iPhone the share sheet offers "Save to Files", which is the most reliable path.
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: 'Potty Off backup' }); await db.meta.put({ key: 'lastBackup', value: Date.now() }); return; }
    catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  await db.meta.put({ key: 'lastBackup', value: Date.now() });
}

export class BackupError extends Error {}

export function parseBackup(text: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new BackupError('That file is not valid JSON.'); }
  const b = raw as Partial<Backup>;
  if (!b || b.app !== 'ascend' || typeof b.tables !== 'object' || !b.tables) throw new BackupError('That file is not a Potty Off backup.');
  if ((b.schemaVersion ?? 0) > SCHEMA_VERSION) throw new BackupError('This backup was made by a newer version of Potty Off. Update the app first.');
  const t = b.tables as Partial<Backup['tables']>;
  const arr = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []);
  const tables: Backup['tables'] = {
    exercises: arr(t.exercises), routines: arr(t.routines), folders: arr(t.folders), workouts: arr(t.workouts),
    bodyWeights: arr(t.bodyWeights), personalRecords: arr(t.personalRecords), settings: arr(t.settings),
  };
  for (const w of tables.workouts) {
    if (typeof w.id !== 'string' || typeof w.startedAt !== 'number' || !Array.isArray(w.exercises)) throw new BackupError('A workout in the backup is malformed.');
  }
  return { app: 'ascend', schemaVersion: b.schemaVersion ?? SCHEMA_VERSION, exportedAt: b.exportedAt ?? '', tables };
}

export function summarize(b: Backup) {
  return { workouts: b.tables.workouts.filter((w) => w.status === 'finished').length, routines: b.tables.routines.length, bodyWeights: b.tables.bodyWeights.length, customExercises: b.tables.exercises.length };
}

/** mode 'replace' wipes your data first; 'merge' adds/overwrites by id. */
export async function importBackup(b: Backup, mode: 'replace' | 'merge'): Promise<void> {
  await db.transaction('rw', [db.exercises, db.routines, db.folders, db.workouts, db.bodyWeights, db.personalRecords, db.settings], async () => {
    if (mode === 'replace') {
      for (const e of await db.exercises.toArray()) if (e.isCustom) await db.exercises.delete(e.id);
      await Promise.all([db.routines.clear(), db.folders.clear(), db.workouts.clear(), db.bodyWeights.clear(), db.personalRecords.clear()]);
    }
    // Only one active workout may exist.
    const incomingActive = b.tables.workouts.filter((w) => w.status === 'active');
    if (incomingActive.length) {
      const localActive = await db.workouts.where('status').equals('active').first();
      if (localActive || incomingActive.length > 1) {
        for (const w of incomingActive.slice(localActive ? 0 : 1)) { w.status = 'finished'; w.endedAt = w.endedAt ?? w.startedAt; }
      }
    }
    await db.exercises.bulkPut(b.tables.exercises.map((e) => ({ ...e, isCustom: true })));
    await db.routines.bulkPut(b.tables.routines);
    await db.folders.bulkPut(b.tables.folders);
    await db.workouts.bulkPut(b.tables.workouts);
    await db.bodyWeights.bulkPut(b.tables.bodyWeights);
    if (b.tables.settings[0]) await db.settings.put({ ...DEFAULT_SETTINGS, ...b.tables.settings[0], key: 'settings' });
  });
  await recomputeAllPrs();
}
