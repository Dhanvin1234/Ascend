import { db } from '../db/db';
import { updateSettings } from '../hooks/useSettings';
import { dayKey } from './calc/dates';

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** 0 = Monday … 6 = Sunday */
export function todayIndex(d = new Date()): number {
  return (d.getDay() + 6) % 7;
}

export interface SplitTemplate {
  name: string;
  description: string;
  days: (string | null)[];
}

export const SPLIT_TEMPLATES: SplitTemplate[] = [
  { name: 'PPL + Upper/Lower', description: '5 days: Push, Pull, Legs, Upper, Lower', days: ['starter-ppl-push', 'starter-ppl-pull', 'starter-ppl-legs', 'starter-ul-upper-a', 'starter-ul-lower-a', null, null] },
  { name: 'Push / Pull / Legs ×2', description: '6 days, each muscle twice a week', days: ['starter-ppl-push', 'starter-ppl-pull', 'starter-ppl-legs', 'starter-ppl-push', 'starter-ppl-pull', 'starter-ppl-legs', null] },
  { name: 'Upper / Lower', description: '4 days', days: ['starter-ul-upper-a', 'starter-ul-lower-a', null, 'starter-ul-upper-b', 'starter-ul-lower-b', null, null] },
  { name: 'Full Body 3x', description: 'Mon, Wed, Fri', days: ['starter-fb-a', null, 'starter-fb-b', null, 'starter-fb-c', null, null] },
  { name: 'Arnold Split', description: '6 days: Chest & Back, Shoulders & Arms, Legs, twice', days: ['starter-arnold-chest-back', 'starter-arnold-shoulders-arms', 'starter-arnold-legs', 'starter-arnold-chest-back', 'starter-arnold-shoulders-arms', 'starter-arnold-legs', null] },
  { name: 'Batman Split', description: '6 days: Chest & Back, Arms & Shoulders, Legs, each with A and B versions', days: ['starter-batman-chest-back-a', 'starter-batman-arms-shoulders-a', 'starter-batman-legs-a', 'starter-batman-chest-back-b', 'starter-batman-arms-shoulders-b', 'starter-batman-legs-b', null] },
  { name: '5x5 Strength', description: 'Mon, Wed, Fri alternating A/B', days: ['starter-5x5-a', null, 'starter-5x5-b', null, 'starter-5x5-a', null, null] },
];

export async function applyTemplate(t: SplitTemplate) {
  const ids = new Set((await db.routines.toArray()).map((r) => r.id));
  await updateSettings({ weekPlan: t.days.map((d) => (d && ids.has(d) ? d : null)), weeklyGoal: t.days.filter(Boolean).length });
}

export async function setDay(day: number, routineId: string | null) {
  const s = await db.settings.get('settings');
  const plan = [...(s?.weekPlan ?? Array(7).fill(null))];
  plan[day] = routineId;
  await updateSettings({ weekPlan: plan, weeklyGoal: Math.max(1, plan.filter(Boolean).length) });
}

export interface DayRef {
  key: string; // YYYY-MM-DD
  date: Date;
  weekday: number; // 0 = Monday
}

/** Accepts a date key (YYYY-MM-DD) or a weekday index (0–6, meaning that day of the current week). */
export function parseDay(param: string | undefined, now = new Date()): DayRef {
  let date: Date;
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) {
    const [y, m, d] = param.split('-').map(Number);
    date = new Date(y, m - 1, d);
  } else {
    const i = Math.min(6, Math.max(0, Number(param) || 0));
    date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayIndex(now) + i);
  }
  return { key: dayKey(date), date, weekday: todayIndex(date) };
}

type PlanSettings = { weekPlan?: (string | null)[]; dayPlans?: Record<string, string | null> };

/** The workout planned for a date: a one-off pick for that date, otherwise the weekly split. */
export function plannedFor(s: PlanSettings, key: string): string | null {
  if (s.dayPlans && key in s.dayPlans) return s.dayPlans[key];
  return s.weekPlan?.[parseDay(key).weekday] ?? null;
}

export function isOneOff(s: PlanSettings, key: string): boolean {
  return !!s.dayPlans && key in s.dayPlans;
}

/** Pick a workout (or rest) for one date only. */
export async function setDate(key: string, routineId: string | null) {
  const s = await db.settings.get('settings');
  await updateSettings({ dayPlans: { ...(s?.dayPlans ?? {}), [key]: routineId } });
}

/** Remove a one-off pick so the date follows the weekly split again. */
export async function clearDate(key: string) {
  const s = await db.settings.get('settings');
  const next = { ...(s?.dayPlans ?? {}) };
  delete next[key];
  await updateSettings({ dayPlans: next });
}

/** Set the workout for every <weekday> and drop this date's one-off pick. */
export async function setWeekdayFrom(key: string, routineId: string | null) {
  await setDay(parseDay(key).weekday, routineId);
  const s = await db.settings.get('settings');
  if (s?.dayPlans && key in s.dayPlans) await clearDate(key);
}

/** Save (or update) a custom split and make it this week's plan. */
export async function saveCustomSplit(split: { id?: string; name: string; days: (string | null)[] }) {
  const s = await db.settings.get('settings');
  const list = [...(s?.customSplits ?? [])];
  const id = split.id ?? `custom-${Date.now().toString(36)}`;
  const entry = { id, name: split.name.trim() || 'My split', days: split.days.slice(0, 7) };
  const at = list.findIndex((x) => x.id === id);
  if (at >= 0) list[at] = entry; else list.push(entry);
  await updateSettings({ customSplits: list, weekPlan: entry.days, weeklyGoal: Math.max(1, entry.days.filter(Boolean).length) });
  return entry;
}

export async function deleteCustomSplit(id: string) {
  const s = await db.settings.get('settings');
  await updateSettings({ customSplits: (s?.customSplits ?? []).filter((x) => x.id !== id) });
}

/** Creates an empty workout the user fills in later (from the day screen). */
export async function createEmptyRoutine(name: string): Promise<string> {
  const all = await db.routines.toArray();
  const id = `r-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  await db.routines.put({ id, name: name.trim() || 'New workout', notes: '', order: Math.max(-1, ...all.map((r) => r.order)) + 1, exercises: [] });
  return id;
}
