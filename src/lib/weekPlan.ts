import { db } from '../db/db';
import { updateSettings } from '../hooks/useSettings';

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
