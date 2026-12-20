import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import type { Routine, SetType } from '../db/types';
import { useSettings } from '../hooks/useSettings';
import { useActiveWorkout } from '../hooks/useActiveWorkout';
import { DAY_NAMES, setDay, todayIndex } from '../lib/weekPlan';
import { startWorkout } from '../lib/workout';
import { unlockAudio } from '../lib/sound';
import { haptic } from '../lib/haptics';
import { fromDisplay, toDisplay } from '../lib/calc/units';
import { MuscleBadge } from '../components/ExerciseList';
import { NumInput, formatTime } from '../components/NumInput';
import { Sheet } from '../components/Sheet';
import { Button, Card, Empty, Page } from '../components/ui';
import { IconCheck, IconEdit, IconPlay, IconPlus } from '../components/Icons';
import ActiveWorkout from './ActiveWorkout';

const TYPE_LABEL: Record<SetType, string> = { warmup: 'W', normal: '', drop: 'D', failure: 'F' };
const TYPE_CLS: Record<SetType, string> = { warmup: 'text-warn', normal: 'text-fg', drop: 'text-info', failure: 'text-danger' };

export default function DayPlan() {
  const day = Number(useParams().day);
  const nav = useNavigate();
  const s = useSettings();
  const active = useActiveWorkout();
  const rid = s.weekPlan?.[day] ?? null;
  const routine = useLiveQuery(async () => (rid ? (await db.routines.get(rid)) ?? null : null), [rid]);
  const routines = useLiveQuery(() => db.routines.orderBy('order').toArray(), []) ?? [];
  const exMap = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);
  const [picking, setPicking] = useState(false);
  const [autoTick, setAutoTick] = useState<{ ex: number; set: number } | undefined>();

  // When this day's workout is running, the day screen is the live workout.
  if (active && routine && active.routineId === routine.id) {
    return <ActiveWorkout workout={active} autoTick={autoTick} onAutoTicked={() => setAutoTick(undefined)} />;
  }

  const unit = s.unit;
  const isToday = day === todayIndex();
  const otherActive = active && (!routine || active.routineId !== routine.id);

  async function saveRoutine(fn: (r: Routine) => void) {
    if (!routine) return;
    const r = structuredClone(routine);
    fn(r);
    await db.routines.put(r);
  }

  async function begin(tick?: { ex: number; set: number }) {
    if (!routine || otherActive) return;
    unlockAudio();
    haptic(10);
    setAutoTick(tick);
    await startWorkout(routine);
  }

  return (
    <Page back="Back" title={DAY_NAMES[day]} subtitle={<span>{isToday && <span className="text-accent font-semibold">Today · </span>}{routine ? routine.name : 'Rest day'}</span>}
      right={<Button variant="ghost" className="min-h-9 h-9 px-3" onClick={() => setPicking(true)}>Change</Button>}>
      {!routine ? (
        <Empty title="Rest day" text="Recovery is part of the plan. Want to train anyway?" action={<Button onClick={() => setPicking(true)}>Assign a workout</Button>} />
      ) : (
        <>
          {otherActive && (
            <Card className="mb-4 border-warn/40">
              <div className="text-[15px]">You have another workout running (<b>{active!.name}</b>). Finish or discard it to start this one.</div>
              <Button variant="secondary" className="mt-3" onClick={() => nav('/workout')}>Go to current workout</Button>
            </Card>
          )}
          <div className="text-muted text-[14px] mb-3">Set your weight and reps, then tick each set as you finish it. Ticking the first set starts the workout timer. Your numbers carry over to next week.</div>
          <div className="space-y-4">
            {routine.exercises.map((re, ei) => {
              const ex = exMap?.get(re.exerciseId);
              const showW = ex?.logType === 'weightReps' || ex?.logType === 'assisted';
              const dur = ex?.logType === 'duration';
              let n = 0;
              return (
                <Card key={ei} className="p-3">
                  <div className="flex items-center gap-3 px-1">
                    {ex && <MuscleBadge muscle={ex.primaryMuscle} size={36} />}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-[16px] truncate">{ex?.name}</div>
                      <div className="text-muted text-[12px]">{re.sets.filter((x) => x.type !== 'warmup').length} sets · rest {formatTime(re.restSec)}</div>
                    </div>
                  </div>
                  <div className="mt-2 grid gap-2 text-[11px] font-bold uppercase tracking-wider text-muted px-1" style={{ gridTemplateColumns: `34px ${showW ? '1fr ' : ''}1fr 44px` }}>
                    <div className="text-center">Set</div>{showW && <div className="text-center">{unit}</div>}<div className="text-center">{dur ? 'Seconds' : 'Reps'}</div><div className="text-center">Done</div>
                  </div>
                  <div className="space-y-1.5 mt-1">
                    {re.sets.map((st, si) => {
                      if (st.type !== 'warmup') n++;
                      return (
                        <div key={si} className="grid gap-2 items-center" style={{ gridTemplateColumns: `34px ${showW ? '1fr ' : ''}1fr 44px` }}>
                          <span className={`h-10 rounded-[10px] bg-surface-2 font-extrabold flex items-center justify-center ${TYPE_CLS[st.type]}`}>{TYPE_LABEL[st.type] || n}</span>
                          {showW && <NumInput ariaLabel={`${ex?.name} set ${si + 1} weight`} decimal placeholder="–"
                            value={st.targetWeightKg !== undefined ? toDisplay(st.targetWeightKg, unit) : undefined}
                            onCommit={(v) => saveRoutine((r) => { r.exercises[ei].sets[si].targetWeightKg = v === undefined ? undefined : fromDisplay(v, unit); })} />}
                          <NumInput ariaLabel={`${ex?.name} set ${si + 1} reps`} placeholder="–" value={st.targetReps}
                            onCommit={(v) => saveRoutine((r) => { r.exercises[ei].sets[si].targetReps = v; })} />
                          <button aria-label={`Tick ${ex?.name} set ${si + 1}`} disabled={!!otherActive} onClick={() => begin({ ex: ei, set: si })}
                            className="press h-10 w-11 rounded-[10px] bg-surface-2 text-muted flex items-center justify-center disabled:opacity-40">
                            <IconCheck size={20} strokeWidth={3} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <button className="press mt-2 w-full h-10 rounded-xl bg-surface-2 text-[14px] font-semibold flex items-center justify-center gap-1"
                    onClick={() => saveRoutine((r) => { const sets = r.exercises[ei].sets; const last = sets[sets.length - 1]; sets.push({ type: 'normal', targetReps: last?.targetReps, targetWeightKg: last?.targetWeightKg }); })}>
                    <IconPlus size={16} />Add set
                  </button>
                </Card>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-5">
            <Button variant="secondary" className="flex items-center justify-center gap-2" onClick={() => nav(`/routine/${routine.id}`)}><IconEdit size={18} />Edit exercises</Button>
            <Button className="flex items-center justify-center gap-2" disabled={!!otherActive} onClick={() => begin()}><IconPlay size={18} />Start</Button>
          </div>
        </>
      )}

      <Sheet open={picking} onClose={() => setPicking(false)} title={`${DAY_NAMES[day]}'s workout`}>
        <div className="space-y-2">
          <button onClick={async () => { await setDay(day, null); setPicking(false); }}
            className={`press w-full text-left min-h-12 px-4 rounded-xl font-semibold ${!rid ? 'bg-accent/15 text-accent' : 'bg-surface-2'}`}>Rest day</button>
          {routines.map((r) => (
            <button key={r.id} onClick={async () => { await setDay(day, r.id); setPicking(false); }}
              className={`press w-full text-left min-h-12 px-4 py-2 rounded-xl ${rid === r.id ? 'bg-accent/15' : 'bg-surface-2'}`}>
              <div className={`font-semibold ${rid === r.id ? 'text-accent' : ''}`}>{r.name}</div>
              <div className="text-muted text-[12px] truncate">{r.exercises.map((e) => exMap?.get(e.exerciseId)?.name).filter(Boolean).join(', ')}</div>
            </button>
          ))}
          <Button block variant="secondary" className="mt-2 flex items-center justify-center gap-2" onClick={() => nav('/routine/new')}><IconPlus size={18} />Create a new workout</Button>
        </div>
      </Sheet>
    </Page>
  );
}
