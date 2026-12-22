import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { useActiveWorkout } from '../hooks/useActiveWorkout';
import { useNow } from '../hooks/useNow';
import { dayKey, weekStart } from '../lib/calc/dates';
import { plannedFor } from '../lib/weekPlan';
import { formatClock, pendingNudge } from '../lib/reminders';
import { BuddyTip, type Mood } from './Buddy';

/** Your buddy at the top of Home, saying the one thing that matters right now. */
export function HomeBuddy() {
  const s = useSettings();
  const active = useActiveWorkout();
  const minute = Math.floor(useNow(30_000) / 60_000);
  const key = dayKey(new Date());
  const rid = plannedFor(s, key);
  const info = useLiveQuery(async () => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const today = await db.workouts.where('startedAt').aboveOrEqual(start.getTime()).filter((w) => w.status === 'finished').count();
    const week = await db.workouts.where('startedAt').aboveOrEqual(weekStart(Date.now()).getTime()).filter((w) => w.status === 'finished').count();
    const routine = rid ? (await db.routines.get(rid))?.name : undefined;
    return { today, week, routine, nudge: await pendingNudge() };
  }, [rid, minute]);
  if (!info) return null;
  const n = s.name ? `, ${s.name}` : '';
  const hasPlan = (s.weekPlan ?? []).some(Boolean);
  let mood: Mood = 'happy';
  let text: string;
  if (active) { mood = 'hype'; text = `You're mid-workout${n}. Finish strong, I'm counting every set.`; }
  else if (info.today > 0) { mood = 'flex'; text = `Beast mode${n}! That's ${info.week} this week. Eat, sleep, come back stronger.`; }
  else if (info.nudge) { mood = 'mad'; text = `Yo${n}, it's past ${formatClock(info.nudge.time)}. ${info.nudge.workout} day. Get yo ahh in the gym.`; }
  else if (info.routine) { mood = 'hype'; text = `${info.routine} day${n}! Tap the big button and I'll track every set.`; }
  else if (hasPlan) { mood = 'chill'; text = `Rest day${n}. Stretch, sleep, eat your protein. Muscles grow when you chill.`; }
  else { mood = 'wink'; text = `Hey${n}! Let's pick a split so I know what we're hitting each day.`; }
  return <BuddyTip mood={mood} className="mt-3">{text}</BuddyTip>;
}
