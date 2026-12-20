import { db } from '../db/db';
import type { Folder, Routine, Workout } from '../db/types';
import { uid } from './id';

export async function nextOrder(): Promise<number> {
  const last = await db.routines.orderBy('order').last();
  return (last?.order ?? -1) + 1;
}

export async function saveRoutine(r: Routine) {
  await db.routines.put(r);
}

export async function duplicateRoutine(r: Routine): Promise<Routine> {
  const copy: Routine = { ...structuredClone(r), id: uid(), name: `${r.name} (copy)`, order: r.order + 0.5 };
  await db.routines.put(copy);
  await normaliseOrder(r.folderId);
  return copy;
}

export async function deleteRoutine(id: string) {
  await db.routines.delete(id);
}

export async function moveRoutine(id: string, folderId: string | undefined) {
  const order = await nextOrder();
  await db.routines.update(id, { folderId, order });
}

/** Persist a new order for the routines of one group. */
export async function reorderRoutines(ids: string[]) {
  await db.transaction('rw', db.routines, async () => {
    for (let i = 0; i < ids.length; i++) await db.routines.update(ids[i], { order: i });
  });
}

async function normaliseOrder(folderId: string | undefined) {
  const rs = (await db.routines.toArray()).filter((r) => r.folderId === folderId).sort((a, b) => a.order - b.order);
  await reorderRoutines(rs.map((r) => r.id));
}

export async function createFolder(name: string): Promise<Folder> {
  const last = await db.folders.orderBy('order').last();
  const f: Folder = { id: uid(), name, order: (last?.order ?? -1) + 1 };
  await db.folders.put(f);
  return f;
}

export async function renameFolder(id: string, name: string) {
  await db.folders.update(id, { name });
}

/** Deleting a folder keeps its routines (they move to "My routines"). */
export async function deleteFolder(id: string) {
  await db.transaction('rw', db.folders, db.routines, async () => {
    const rs = await db.routines.where('folderId').equals(id).toArray();
    for (const r of rs) await db.routines.update(r.id, { folderId: undefined });
    await db.folders.delete(id);
  });
}

export async function reorderFolders(ids: string[]) {
  await db.transaction('rw', db.folders, async () => {
    for (let i = 0; i < ids.length; i++) await db.folders.update(ids[i], { order: i });
  });
}

export async function routineFromWorkout(w: Workout): Promise<Routine> {
  const r: Routine = {
    id: uid(),
    name: w.name,
    order: await nextOrder(),
    notes: '',
    exercises: w.exercises.map((we) => ({
      exerciseId: we.exerciseId,
      restSec: we.restSec,
      notes: we.notes || undefined,
      sets: we.sets.map((s) => ({ type: s.type, targetReps: s.reps, targetWeightKg: s.weightKg })),
    })),
  };
  await db.routines.put(r);
  return r;
}
