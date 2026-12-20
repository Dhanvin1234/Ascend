import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { useActiveWorkout } from '../hooks/useActiveWorkout';
import { useRanks } from '../hooks/useRanks';
import { weekStart, weeklyStreak, formatDurationWords } from '../lib/calc/dates';
import { setsPerMuscle, workoutVolumeKg } from '../lib/calc/volume';
import { formatWeight } from '../lib/calc/units';
import { TIER_COLORS, TIERS } from '../lib/calc/ranks';
import { startWorkout } from '../lib/workout';
import { dayKey } from '../lib/calc/dates';
import { DAY_NAMES, plannedFor, todayIndex } from '../lib/weekPlan';
import { unlockAudio } from '../lib/sound';
import { Wordmark } from '../components/Logo';
import { Ring } from '../components/Ring';
import { BodyMap } from '../components/BodyMap';
import { TierBadge } from '../components/TierBadge';
import { ProgressBar } from './Ranks';
import { Button, Card, SectionTitle } from '../components/ui';
import { IconChevronRight, IconFlame, IconPlay } from '../components/Icons';

export default function Home() {
  const nav = useNavigate();
  const settings = useSettings();
  const active = useActiveWorkout();
  const ranks = useRanks();
  const data = useLiveQuery(async () => {
    const finished = await db.workouts.where('status').equals('finished').toArray();
    const ex = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    return { finished, ex };
  }, []);
  const todayRid = plannedFor(settings, dayKey(new Date()));
  const todayRoutine = useLiveQuery(async () => (todayRid ? (await db.routines.get(todayRid)) ?? null : null), [todayRid]);
  const finished = data?.finished ?? [];
  const thisWeek = finished.filter((w) => w.startedAt >= weekStart(Date.now()).getTime()).length;
  const streak = weeklyStreak(finished.map((w) => w.startedAt), settings.weeklyGoal);
  const last7 = finished.filter((w) => w.startedAt >= Date.now() - 7 * 86400000);
  const heat = data ? setsPerMuscle(last7, data.ex) : {};
  const last = [...finished].sort((a, b) => b.startedAt - a.startedAt)[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const goalHit = thisWeek >= settings.weeklyGoal;

  return (
    <div className="anim-page px-5 pb-40 pt-safe">
      <div className="flex items-center justify-between min-h-11"><Wordmark /></div>
      <div className="text-muted text-[15px] mt-4">{greeting}</div>
      <h1 className="text-[30px] font-extrabold tracking-tight leading-tight">{active ? 'Workout in progress' : goalHit ? 'Goal smashed. Keep climbing.' : 'Ready to climb?'}</h1>

      <Card className="mt-5 flex items-center gap-5">
        <Ring value={thisWeek} max={settings.weeklyGoal} size={112}>
          <div className="text-[28px] font-extrabold tnum leading-none">{thisWeek}<span className="text-muted text-[17px]">/{settings.weeklyGoal}</span></div>
          <div className="text-muted text-[11px] font-semibold uppercase tracking-wider mt-1">this week</div>
        </Ring>
        <div className="flex-1">
          <div className="flex items-center gap-2 text-accent"><IconFlame size={22} /><span className="text-[26px] font-extrabold tnum">{streak}</span></div>
          <div className="text-muted text-[14px]">week streak</div>
          <div className="text-[14px] mt-3 leading-snug">{goalHit ? 'Weekly goal hit. Your streak is safe.' : `${settings.weeklyGoal - thisWeek} more ${settings.weeklyGoal - thisWeek === 1 ? 'workout' : 'workouts'} to hit your goal.`}</div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 mt-4">
        <Button onClick={async () => { unlockAudio(); if (!active) await startWorkout(); nav('/workout'); }} className="flex items-center justify-center gap-2 h-14">
          <IconPlay size={18} />{active ? 'Resume' : 'Quick start'}
        </Button>
        <Button variant="secondary" onClick={() => nav('/workout')} className="h-14">Routines</Button>
      </div>

      <SectionTitle right={<button className="text-accent text-[14px] font-semibold" onClick={() => nav('/workout')}>Week plan</button>}>Today · {DAY_NAMES[todayIndex()]}</SectionTitle>
      <Card onClick={() => nav(`/day/${dayKey(new Date())}`)} className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[18px] truncate">{todayRoutine ? todayRoutine.name : todayRid === null && !settings.weekPlan?.some(Boolean) ? 'No plan yet' : 'Rest day'}</div>
          <div className="text-muted text-[13px] truncate">{todayRoutine ? `${todayRoutine.exercises.length} exercises · tap to log weights and tick sets` : settings.weekPlan?.some(Boolean) ? 'Recover well. Tap to train anyway.' : 'Pick a split like Push / Pull / Legs on the Workout tab.'}</div>
        </div>
        <IconChevronRight className="text-muted" />
      </Card>

      <SectionTitle>Muscles · last 7 days</SectionTitle>
      <Card className="pt-5"><BodyMap sets={heat} /></Card>

      <SectionTitle right={<button className="text-accent text-[14px] font-semibold" onClick={() => nav('/profile/ranks')}>All ranks</button>}>Strength rank</SectionTitle>
      {ranks?.overall ? (
        <Card onClick={() => nav('/profile/ranks')} className="flex items-center gap-4">
          <TierBadge tier={ranks.overall.tier} size={68} />
          <div className="flex-1 min-w-0">
            <div className="text-[22px] font-extrabold" style={{ color: TIER_COLORS[ranks.overall.tier] }}>{ranks.overall.tier}</div>
            <div className="mt-2"><ProgressBar value={ranks.overall.progress} color={TIER_COLORS[ranks.overall.tier]} /></div>
            <div className="text-muted text-[13px] mt-1.5">{ranks.overall.tierIndex < TIERS.length - 1 ? `Next: ${TIERS[ranks.overall.tierIndex + 1]}` : 'Top tier'}</div>
          </div>
        </Card>
      ) : (
        <Card onClick={() => nav('/profile/ranks')} className="flex items-center gap-4">
          <TierBadge tier="Foothill" size={60} locked />
          <div className="flex-1 text-[15px]">{!ranks?.sex || !ranks?.bodyWeightKg ? 'Add your body weight to unlock strength ranks.' : 'Log a squat, bench, deadlift, press or row to get ranked.'}</div>
          <IconChevronRight className="text-muted" />
        </Card>
      )}

      {last && (
        <>
          <SectionTitle>Last workout</SectionTitle>
          <Card onClick={() => nav(`/history/${last.id}`)}>
            <div className="font-bold text-[17px]">{last.name}</div>
            <div className="text-muted text-[13px]">{new Date(last.startedAt).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })} · {formatDurationWords((last.endedAt ?? last.startedAt) - last.startedAt)} · {formatWeight(workoutVolumeKg(last), settings.unit)}</div>
          </Card>
        </>
      )}
    </div>
  );
}
