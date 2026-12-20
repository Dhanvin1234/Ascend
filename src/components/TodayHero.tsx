import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { useActiveWorkout } from '../hooks/useActiveWorkout';
import { dayKey } from '../lib/calc/dates';
import { DAY_NAMES, plannedFor, todayIndex } from '../lib/weekPlan';
import { startWorkout } from '../lib/workout';
import { unlockAudio } from '../lib/sound';
import { haptic } from '../lib/haptics';
import { IconCheck, IconChevronRight, IconPlay } from './Icons';

/** The first thing on Home: today's day, today's planned workout, and one big button. */
export function TodayHero() {
  const nav = useNavigate();
  const s = useSettings();
  const active = useActiveWorkout();
  const key = dayKey(new Date());
  const rid = plannedFor(s, key);
  const routine = useLiveQuery(async () => (rid ? (await db.routines.get(rid)) ?? null : null), [rid]);
  const exNames = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e.name])), []);
  const doneToday = useLiveQuery(async () => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    return db.workouts.where('startedAt').aboveOrEqual(start.getTime()).filter((w) => w.status === 'finished').toArray();
  }, []) ?? [];
  const hasPlan = (s.weekPlan ?? []).some(Boolean) || Object.values(s.dayPlans ?? {}).some(Boolean);
  const date = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
  const doneThis = doneToday.find((w) => (rid && w.routineId === rid)) ?? (doneToday.length ? doneToday[doneToday.length - 1] : undefined);

  async function start() {
    unlockAudio();
    haptic(12);
    if (!active && routine) await startWorkout(routine);
    nav(active && active.routineId !== routine?.id ? '/workout' : `/day/${key}`);
  }

  let title: string;
  let sub: string;
  let button: { label: string; onClick: () => void; done?: boolean };
  if (active) {
    title = active.name;
    sub = 'Workout in progress. Your sets are saved as you go.';
    button = { label: 'Resume workout', onClick: () => nav(active.routineId && active.routineId === rid ? `/day/${key}` : '/workout') };
  } else if (doneThis && (!routine || doneThis.routineId === routine.id)) {
    title = doneThis.name;
    sub = 'Done for today. Rest up and come back tomorrow.';
    button = { label: 'View workout', onClick: () => nav(`/history/${doneThis.id}`), done: true };
  } else if (routine) {
    title = routine.name;
    const names = routine.exercises.map((e) => exNames?.get(e.exerciseId)).filter(Boolean);
    sub = `${routine.exercises.length} exercises · ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}`;
    button = { label: "Start today's workout", onClick: start };
  } else if (hasPlan) {
    title = 'Rest day';
    sub = 'Recovery is part of the plan. Want to train anyway?';
    button = { label: 'Pick a workout for today', onClick: () => nav(`/day/${key}`) };
  } else {
    title = 'No plan yet';
    sub = 'Pick a split like Push / Pull / Legs and your week fills itself in.';
    button = { label: 'Pick your split', onClick: () => nav('/workout?split=1') };
  }

  return (
    <div data-tour="today" className="mt-5 rounded-[24px] p-5 bg-gradient-to-br from-accent/20 via-surface to-surface border border-accent/30">
      <div className="text-accent text-[13px] font-extrabold uppercase tracking-[.1em]">{DAY_NAMES[todayIndex()]} · {date}</div>
      <div className="text-[28px] font-extrabold tracking-tight leading-tight mt-1">{title}</div>
      <div className="text-muted text-[14px] mt-1">{sub}</div>
      <button onClick={button.onClick}
        className={`press mt-4 w-full h-16 rounded-2xl text-[18px] font-extrabold flex items-center justify-center gap-2 ${button.done ? 'bg-surface-2 text-fg' : 'bg-accent text-accent-ink shadow-[0_8px_30px_-8px_var(--color-accent)]'}`}>
        {button.done ? <IconCheck size={22} strokeWidth={3} /> : <IconPlay size={20} />}{button.label}
      </button>
      {!active && routine && !button.done && (
        <button onClick={() => nav(`/day/${key}`)} className="w-full mt-3 text-[14px] font-semibold text-muted flex items-center justify-center gap-1">
          See the sets and weights first<IconChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
