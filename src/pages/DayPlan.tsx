import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import type { Exercise, Routine, SetType } from '../db/types';
import { useSettings } from '../hooks/useSettings';
import { useActiveWorkout } from '../hooks/useActiveWorkout';
import { DAY_NAMES, clearDate, isOneOff, parseDay, plannedFor, setDate, setWeekdayFrom } from '../lib/weekPlan';
import { dayKey } from '../lib/calc/dates';
import { startWorkout } from '../lib/workout';
import { unlockAudio } from '../lib/sound';
import { haptic } from '../lib/haptics';
import { fromDisplay, toDisplay } from '../lib/calc/units';
import { ExerciseList, MuscleBadge } from '../components/ExerciseList';
import { NumInput, formatTime } from '../components/NumInput';
import { Sheet } from '../components/Sheet';
import { Button, Card, Empty, Page } from '../components/ui';
import { IconCheck, IconEdit, IconMore, IconPlay, IconPlus } from '../components/Icons';
import ActiveWorkout from './ActiveWorkout';

const TYPE_LABEL: Record<SetType, string> = { warmup: 'W', normal: '', drop: 'D', failure: 'F' };
const TYPE_CLS: Record<SetType, string> = { warmup: 'text-warn', normal: 'text-fg', drop: 'text-info', failure: 'text-danger' };

export default function DayPlan() {
  const ref = parseDay(useParams().day);
  const day = ref.weekday;
  const nav = useNavigate();
  const s = useSettings();
  const active = useActiveWorkout();
  const rid = plannedFor(s, ref.key);
  const oneOff = isOneOff(s, ref.key);
  const routine = useLiveQuery(async () => (rid ? (await db.routines.get(rid)) ?? null : null), [rid]);
  const routines = useLiveQuery(() => db.routines.orderBy('order').toArray(), []) ?? [];
  const exMap = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);
  const [picking, setPicking] = useState(false);
  const [autoTick, setAutoTick] = useState<{ ex: number; set: number } | undefined>();
  const [scope, setScope] = useState<'date' | 'weekly'>('weekly');
  const [menu, setMenu] = useState<number | null>(null);
  const [adding, setAdding] = useState<'add' | number | null>(null);
  const [picked, setPicked] = useState<Exercise[]>([]);

  // When this day's workout is running, the day screen is the live workout.
  if (active && routine && active.routineId === routine.id) {
    return <ActiveWorkout workout={active} autoTick={autoTick} onAutoTicked={() => setAutoTick(undefined)} />;
  }

  const unit = s.unit;
  const isToday = ref.key === dayKey(new Date());
  const dateLabel = ref.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  async function assign(id: string | null) {
    if (scope === 'date') await setDate(ref.key, id);
    else await setWeekdayFrom(ref.key, id);
    setPicking(false);
  }

  function newSets(e: Exercise) {
    return [1, 2, 3].map(() => ({ type: 'normal' as SetType, targetReps: e.logType === 'duration' ? undefined : 10 }));
  }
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
    <Page back="Back" title={DAY_NAMES[day]} subtitle={<span>{isToday ? <span className="text-accent font-semibold">Today · </span> : `${dateLabel} · `}{routine ? routine.name : 'Rest day'}{oneOff ? ' (this date only)' : ''}</span>}
      right={<Button variant="ghost" className="min-h-9 h-9 px-3" onClick={() => { setScope(oneOff ? 'date' : 'weekly'); setPicking(true); }}>Change</Button>}>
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
                    <button aria-label={`Options for ${ex?.name}`} className="press h-10 w-10 -mr-1 rounded-full flex items-center justify-center text-muted" onClick={() => setMenu(ei)}><IconMore size={20} /></button>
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
          <button className="press mt-4 w-full min-h-12 rounded-2xl border border-dashed border-line text-accent font-semibold flex items-center justify-center gap-2"
            onClick={() => { setPicked([]); setAdding('add'); }}><IconPlus size={18} />Add exercise</button>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <Button variant="secondary" className="flex items-center justify-center gap-2" onClick={() => nav(`/routine/${routine.id}`)}><IconEdit size={18} />Edit exercises</Button>
            <Button className="flex items-center justify-center gap-2" disabled={!!otherActive} onClick={() => begin()}><IconPlay size={18} />Start</Button>
          </div>
        </>
      )}

      <Sheet open={picking} onClose={() => setPicking(false)} title={`Workout for ${DAY_NAMES[day]}`}>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-2 mb-3" role="radiogroup" aria-label="Apply to">
          {([['weekly', `Every ${DAY_NAMES[day]}`], ['date', `Only ${dateLabel}`]] as const).map(([k, label]) => (
            <button key={k} role="radio" aria-checked={scope === k} onClick={() => setScope(k)}
              className={`h-10 rounded-[10px] text-[14px] font-semibold ${scope === k ? 'bg-accent text-accent-ink' : 'text-muted'}`}>{label}</button>
          ))}
        </div>
        <div className="space-y-2">
          {oneOff && (
            <button onClick={async () => { await clearDate(ref.key); setPicking(false); }}
              className="press w-full text-left min-h-12 px-4 rounded-xl bg-surface-2 font-semibold text-accent">Back to the weekly split</button>
          )}
          <button onClick={() => assign(null)}
            className={`press w-full text-left min-h-12 px-4 rounded-xl font-semibold ${!rid ? 'bg-accent/15 text-accent' : 'bg-surface-2'}`}>Rest day</button>
          {routines.map((r) => (
            <button key={r.id} onClick={() => assign(r.id)}
              className={`press w-full text-left min-h-12 px-4 py-2 rounded-xl ${rid === r.id ? 'bg-accent/15' : 'bg-surface-2'}`}>
              <div className={`font-semibold ${rid === r.id ? 'text-accent' : ''}`}>{r.name}</div>
              <div className="text-muted text-[12px] truncate">{r.exercises.map((e) => exMap?.get(e.exerciseId)?.name).filter(Boolean).join(', ')}</div>
            </button>
          ))}
          <Button block variant="secondary" className="mt-2 flex items-center justify-center gap-2" onClick={() => nav('/routine/new')}><IconPlus size={18} />Create a new workout</Button>
        </div>
      </Sheet>
      <Sheet open={menu !== null} onClose={() => setMenu(null)} title={menu !== null ? exMap?.get(routine?.exercises[menu]?.exerciseId ?? '')?.name ?? 'Exercise' : ''}>
        {menu !== null && routine && (
          <div className="space-y-2">
            <div className="text-muted text-[13px] -mt-1 mb-2">Changes apply to {routine.name} on every day it's planned.</div>
            <button className="press w-full text-left min-h-12 px-4 rounded-xl bg-surface-2 font-semibold" onClick={() => { const i = menu; setMenu(null); setAdding(i); }}>Swap for another exercise</button>
            <button className="press w-full text-left min-h-12 px-4 rounded-xl bg-surface-2 font-semibold disabled:opacity-40" disabled={menu === 0}
              onClick={async () => { const i = menu; await saveRoutine((r) => { const [x] = r.exercises.splice(i, 1); r.exercises.splice(i - 1, 0, x); }); setMenu(null); }}>Move up</button>
            <button className="press w-full text-left min-h-12 px-4 rounded-xl bg-surface-2 font-semibold disabled:opacity-40" disabled={menu === routine.exercises.length - 1}
              onClick={async () => { const i = menu; await saveRoutine((r) => { const [x] = r.exercises.splice(i, 1); r.exercises.splice(i + 1, 0, x); }); setMenu(null); }}>Move down</button>
            <button className="press w-full text-left min-h-12 px-4 rounded-xl bg-surface-2 font-semibold disabled:opacity-40" disabled={routine.exercises[menu].sets.length <= 1}
              onClick={async () => { const i = menu; await saveRoutine((r) => { r.exercises[i].sets.pop(); }); setMenu(null); }}>Remove last set</button>
            <button className="press w-full text-left min-h-12 px-4 rounded-xl bg-surface-2 font-semibold text-danger"
              onClick={async () => { const i = menu; await saveRoutine((r) => { r.exercises.splice(i, 1); }); setMenu(null); }}>Remove exercise</button>
          </div>
        )}
      </Sheet>

      <Sheet open={adding !== null} onClose={() => setAdding(null)} title={adding === 'add' ? 'Add exercises' : 'Swap exercise'} tall
        right={adding === 'add' ? <Button className="min-h-9 h-9 px-4 text-[14px]" disabled={!picked.length} onClick={async () => {
          const list = picked;
          await saveRoutine((r) => { r.exercises.push(...list.map((e) => ({ exerciseId: e.id, restSec: s.defaultRestSec, sets: newSets(e) }))); });
          setAdding(null);
        }}>Add{picked.length ? ` (${picked.length})` : ''}</Button> : undefined}>
        <ExerciseList multi={adding === 'add'} selected={new Set(picked.map((p) => p.id))} onSelect={async (e) => {
          if (adding === 'add') { setPicked((c) => (c.some((x) => x.id === e.id) ? c.filter((x) => x.id !== e.id) : [...c, e])); return; }
          const i = adding as number;
          await saveRoutine((r) => {
            const old = r.exercises[i];
            const sameKind = exMap?.get(old.exerciseId)?.logType === e.logType;
            r.exercises[i] = { ...old, exerciseId: e.id, sets: sameKind ? old.sets.map((x) => ({ ...x, targetWeightKg: undefined })) : newSets(e) };
          });
          setAdding(null);
        }} />
      </Sheet>
    </Page>
  );
}
