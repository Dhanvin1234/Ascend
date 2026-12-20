import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { seed } from '../db/seed';
import type { Workout } from '../db/types';
import { checkSetForPrs, finishWorkout, previousSets, recomputeAllPrs, startWorkout } from './workout';

const day = 86400000;
function finished(id: string, startedAt: number, sets: [number, number][], ex = 'bench-press-barbell'): Workout {
  return {
    id, name: id, status: 'finished', startedAt, endedAt: startedAt + 3600000, notes: '',
    exercises: [{ id: id + '-we', exerciseId: ex, notes: '', restSec: 90, sets: sets.map(([w, r], i) => ({ id: `${id}-s${i}`, type: 'normal', weightKg: w, reps: r, completed: true })) }],
  };
}

beforeEach(async () => {
  await db.delete();
  await db.open();
  await seed();
});

describe('workout persistence and PRs', () => {
  it('seeds 150+ exercises and the starter programs', async () => {
    expect(await db.exercises.count()).toBeGreaterThanOrEqual(150);
    expect(await db.folders.count()).toBe(6);
    expect(await db.routines.count()).toBe(21);
  });

  it('starts a workout from a routine and keeps one active workout', async () => {
    const r = (await db.routines.get('starter-5x5-a'))!;
    const w = await startWorkout(r);
    expect(w.exercises).toHaveLength(3);
    expect((await startWorkout()).id).toBe(w.id); // no second active workout
  });

  it('records no PR the first time, then PRs on improvement', async () => {
    await db.workouts.put(finished('w1', Date.now() - 7 * day, [[60, 8], [60, 8]]));
    await recomputeAllPrs();
    expect(await db.personalRecords.count()).toBe(0);

    const w = await startWorkout();
    w.exercises.push({ id: 'we', exerciseId: 'bench-press-barbell', notes: '', restSec: 90, sets: [{ id: 'a', type: 'normal', weightKg: 62.5, reps: 8, completed: true }] });
    await db.workouts.put(w);
    const hits = await checkSetForPrs(w, w.exercises[0], w.exercises[0].sets[0]);
    expect(hits.map((h) => h.type).sort()).toEqual(['e1rm', 'volume', 'weight']);
    await finishWorkout(w.id);
    expect(await db.personalRecords.where('workoutId').equals(w.id).count()).toBe(3);
  });

  it('recomputes PRs after a past workout is deleted', async () => {
    await db.workouts.bulkPut([finished('a', Date.now() - 14 * day, [[50, 5]]), finished('b', Date.now() - 7 * day, [[55, 5]]), finished('c', Date.now() - day, [[57.5, 5]])]);
    await recomputeAllPrs();
    expect(await db.personalRecords.where('workoutId').equals('b').count()).toBeGreaterThan(0);
    await db.workouts.delete('b');
    await recomputeAllPrs();
    const c = await db.personalRecords.where('workoutId').equals('c').toArray();
    expect(c.find((p) => p.type === 'weight')?.previous).toBe(50);
  });

  it('finds previous sets from the latest finished session', async () => {
    await db.workouts.bulkPut([finished('old', Date.now() - 9 * day, [[40, 10]]), finished('new', Date.now() - 2 * day, [[45, 8], [45, 7]])]);
    const prev = await previousSets('bench-press-barbell');
    expect(prev?.map((s) => s.reps)).toEqual([8, 7]);
  });

  it('drops unfinished sets on finish', async () => {
    const w = await startWorkout((await db.routines.get('starter-5x5-b'))!);
    w.exercises[0].sets[0] = { ...w.exercises[0].sets[0], weightKg: 20, reps: 5, completed: true };
    await db.workouts.put(w);
    const f = (await finishWorkout(w.id))!;
    expect(f.exercises).toHaveLength(1);
    expect(f.exercises[0].sets).toHaveLength(1);
  });
});

describe('week plan carry-over', () => {
  it('copies the weights and reps you did back into the routine', async () => {
    const w = await startWorkout((await db.routines.get('starter-5x5-a'))!);
    const squat = w.exercises[0];
    const firstWork = squat.sets.findIndex((s) => s.type === 'normal');
    squat.sets[firstWork] = { ...squat.sets[firstWork], weightKg: 100, reps: 5, completed: true };
    await db.workouts.put(w);
    await finishWorkout(w.id);
    const r = (await db.routines.get('starter-5x5-a'))!;
    const work = r.exercises[0].sets.filter((s) => s.type === 'normal');
    expect(work[0]).toMatchObject({ targetWeightKg: 100, targetReps: 5 });
    expect(work[1].targetWeightKg).toBeUndefined();
  });
});

describe('backup', () => {
  it('round-trips export and replace-import', async () => {
    const { exportData, importBackup, parseBackup } = await import('./backup');
    await db.workouts.bulkPut([finished('x1', Date.now() - 3 * day, [[50, 5]]), finished('x2', Date.now() - day, [[55, 5]])]);
    await db.bodyWeights.put({ id: 'bw', date: '2026-12-01', weightKg: 80 });
    await db.exercises.put({ id: 'custom-1', name: 'My Lift', primaryMuscle: 'chest', secondaryMuscles: [], equipment: 'other', logType: 'weightReps', instructions: [], isCustom: true });
    await recomputeAllPrs();
    const json = JSON.stringify(await exportData());
    await db.workouts.clear(); await db.bodyWeights.clear(); await db.exercises.delete('custom-1'); await db.personalRecords.clear();
    await importBackup(parseBackup(json), 'replace');
    expect(await db.workouts.count()).toBe(2);
    expect(await db.bodyWeights.count()).toBe(1);
    expect((await db.exercises.get('custom-1'))?.name).toBe('My Lift');
    expect(await db.personalRecords.where('workoutId').equals('x2').count()).toBeGreaterThan(0);
  });
  it('rejects files that are not Potty Off backups', async () => {
    const { parseBackup } = await import('./backup');
    expect(() => parseBackup('nope')).toThrow(/valid JSON/);
    expect(() => parseBackup('{"app":"other"}')).toThrow(/not a Potty Off backup/);
  });
});

describe('calendar plan', () => {
  it('one-off dates win over the weekly split and can be cleared', async () => {
    const { applyTemplate, SPLIT_TEMPLATES, plannedFor, setDate, clearDate, setWeekdayFrom, parseDay } = await import('./weekPlan');
    await applyTemplate(SPLIT_TEMPLATES.find((t) => t.name === 'Arnold Split')!);
    const mon = '2026-12-21'; // a Monday
    expect(parseDay(mon).weekday).toBe(0);
    let s = (await db.settings.get('settings'))!;
    expect(plannedFor(s, mon)).toBe('starter-arnold-chest-back');
    expect(plannedFor(s, '2026-12-27')).toBeNull(); // Sunday rest
    await setDate(mon, 'starter-ppl-push');
    s = (await db.settings.get('settings'))!;
    expect(plannedFor(s, mon)).toBe('starter-ppl-push');
    expect(plannedFor(s, '2026-12-28')).toBe('starter-arnold-chest-back'); // next Monday unchanged
    await clearDate(mon);
    s = (await db.settings.get('settings'))!;
    expect(plannedFor(s, mon)).toBe('starter-arnold-chest-back');
    await setDate(mon, null);
    await setWeekdayFrom(mon, 'starter-ppl-legs');
    s = (await db.settings.get('settings'))!;
    expect(plannedFor(s, mon)).toBe('starter-ppl-legs');
    expect(plannedFor(s, '2027-01-04')).toBe('starter-ppl-legs');
  });

  it('seed upgrade adds the Arnold split without touching edited routines', async () => {
    await db.routines.update('starter-ppl-push', { name: 'My Push' });
    await db.routines.delete('starter-arnold-legs');
    await db.meta.put({ key: 'seedVersion', value: 1 });
    await seed();
    expect((await db.routines.get('starter-ppl-push'))!.name).toBe('My Push');
    expect(await db.routines.get('starter-arnold-legs')).toBeTruthy();
    await db.routines.delete('starter-arnold-legs');
    await seed(); // already on v2: deleted starters stay deleted
    expect(await db.routines.get('starter-arnold-legs')).toBeUndefined();
  });

  it('short calendar tags fit', async () => {
    const { shortName } = await import('../pages/PlanCalendar');
    expect(shortName('Push')).toBe('Push');
    expect(shortName('Shoulders & Arms')).toBe('S&A');
    expect(shortName('Legs (Arnold)')).toBe('Legs');
    expect(shortName('Upper A')).toBe('UA');
  });
});

describe('starter programs', () => {
  it('only reference real exercises and every split template routine exists', async () => {
    const { STARTER_ROUTINES } = await import('../data/programs');
    const { SPLIT_TEMPLATES } = await import('./weekPlan');
    const ids = new Set((await db.exercises.toArray()).map((e) => e.id));
    for (const r of STARTER_ROUTINES) for (const e of r.exercises) expect(ids.has(e.exerciseId), `${r.id}: ${e.exerciseId}`).toBe(true);
    const rids = new Set(STARTER_ROUTINES.map((r) => r.id));
    for (const t of SPLIT_TEMPLATES) for (const d of t.days) if (d) expect(rids.has(d), d).toBe(true);
  });
});

describe('rank groups', () => {
  it('only reference real exercises', async () => {
    const { GROUP_EXERCISES } = await import('./calc/ranks');
    const ids = new Set((await db.exercises.toArray()).map((e) => e.id));
    for (const [g, m] of Object.entries(GROUP_EXERCISES)) for (const id of Object.keys(m)) expect(ids.has(id), `${g}: ${id}`).toBe(true);
  });
});

describe('reminders and custom splits', () => {
  it('builds a weekly calendar file for each training day', async () => {
    const { buildIcs } = await import('./reminders');
    const ics = buildIcs({ weekPlan: ['a', null, 'b', null, null, null, null], reminders: { enabled: true, time: '18:30' } },
      new Map([['a', 'Push'], ['b', 'Legs']]), 'https://x.test/', new Date(2026, 11, 20, 12)); // Sunday
    expect(ics.match(/BEGIN:VEVENT/g)!.length).toBe(2);
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO');
    expect(ics).toContain('DTSTART:20261221T183000'); // next Monday
    expect(ics).toContain('DTSTART:20261223T183000'); // next Wednesday
    expect(ics).toContain('TRIGGER:PT0M');
  });
  it('nudges only after the time, on a planned day, before training', async () => {
    const { pendingNudge } = await import('./reminders');
    const { setDate } = await import('./weekPlan');
    await db.settings.update('settings', { reminders: { enabled: true, time: '18:00' } });
    const day = new Date(2026, 11, 21, 19, 0);
    await setDate('2026-12-21', 'starter-ppl-push');
    expect((await pendingNudge(day))?.workout).toBe('Push');
    expect(await pendingNudge(new Date(2026, 11, 21, 17, 0))).toBeNull();
    expect(await pendingNudge(new Date(2026, 11, 22, 19, 0))).toBeNull(); // nothing planned that day
  });
  it('saves a custom split and applies it', async () => {
    const { saveCustomSplit, createEmptyRoutine } = await import('./weekPlan');
    const id = await createEmptyRoutine('Chest');
    const c = await saveCustomSplit({ name: 'Bro split', days: [id, null, 'starter-ppl-legs', null, null, null, null] });
    const s = (await db.settings.get('settings'))!;
    expect(s.customSplits).toHaveLength(1);
    expect(s.weekPlan[0]).toBe(id);
    expect(s.weeklyGoal).toBe(2);
    await saveCustomSplit({ ...c, name: 'Bro split v2' });
    expect((await db.settings.get('settings'))!.customSplits).toHaveLength(1);
  });
});
