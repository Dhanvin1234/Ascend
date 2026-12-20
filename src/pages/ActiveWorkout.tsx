import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import type { Exercise, LoggedSet, SetType, Workout, WorkoutExercise } from '../db/types';
import { useSettings } from '../hooks/useSettings';
import { useNow } from '../hooks/useNow';
import { useWakeLock } from '../hooks/useWakeLock';
import { formatDuration } from '../lib/calc/dates';
import { formatWeight, fromDisplay, toDisplay, type Unit } from '../lib/calc/units';
import { warmupSets } from '../lib/calc/warmup';
import { haptic } from '../lib/haptics';
import { unlockAudio, playTick } from '../lib/sound';
import { emitPr } from '../lib/events';
import { checkSetForPrs, addExercises, discardWorkout, finishWorkout, mutate, newSet, previousSets } from '../lib/workout';
import { barFor } from './Tools';
import { ExerciseList, MuscleBadge } from '../components/ExerciseList';
import { ExerciseDetail } from '../components/ExerciseDetail';
import { NumInput, formatTime } from '../components/NumInput';
import { Sheet } from '../components/Sheet';
import { Button } from '../components/ui';
import { IconCheck, IconMore, IconNote, IconPlus, IconTimer } from '../components/Icons';

const SET_STYLE: Record<SetType, { label: string; cls: string; name: string }> = {
  warmup: { label: 'W', cls: 'text-warn', name: 'Warm-up' },
  normal: { label: '', cls: 'text-fg', name: 'Normal' },
  drop: { label: 'D', cls: 'text-info', name: 'Drop set' },
  failure: { label: 'F', cls: 'text-danger', name: 'Failure' },
};

const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
const RPE_OPTIONS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

/** Match a set to last session's set of the same kind: k-th warm-up to k-th warm-up, k-th work set to k-th work set. */
export function prevFor(prev: LoggedSet[] | undefined, sets: LoggedSet[], i: number): LoggedSet | undefined {
  if (!prev) return undefined;
  const warm = sets[i].type === 'warmup';
  const k = sets.slice(0, i).filter((s) => (s.type === 'warmup') === warm).length;
  return prev.filter((s) => (s.type === 'warmup') === warm)[k];
}

export function prevLabel(s: LoggedSet | undefined, ex: Exercise | undefined, unit: Unit): string {
  if (!s) return '–';
  if (ex?.logType === 'duration') return formatTime(s.durationSec) || '–';
  if (ex?.logType === 'reps' || !s.weightKg) return s.reps ? `${s.reps} reps` : '–';
  const w = formatWeight(s.weightKg, unit, false);
  return `${ex?.logType === 'assisted' ? '-' : ''}${w} × ${s.reps ?? 0}`;
}

export default function ActiveWorkout({ workout: w, autoTick, onAutoTicked }: { workout: Workout; autoTick?: { ex: number; set: number }; onAutoTicked?: () => void }) {
  const nav = useNavigate();
  const settings = useSettings();
  const unit = settings.unit;
  const now = useNow(1000);
  useWakeLock(true);

  const exIds = w.exercises.map((e) => e.exerciseId);
  const exKey = exIds.join(',');
  const exMap = useLiveQuery(async () => new Map((await db.exercises.bulkGet(exIds)).filter(Boolean).map((e) => [e!.id, e!])), [exKey]);
  const prevMap = useLiveQuery(async () => {
    const m = new Map<string, LoggedSet[] | undefined>();
    for (const id of new Set(exIds)) m.set(id, await previousSets(id, w.id));
    return m;
  }, [exKey, w.id]);

  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<Exercise[]>([]);
  const [setMenu, setSetMenu] = useState<{ weId: string; setId: string } | null>(null);
  const [exMenu, setExMenu] = useState<string | null>(null);
  const [rpeFor, setRpeFor] = useState<{ weId: string; setId: string } | null>(null);
  const [info, setInfo] = useState<Exercise | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [showNotes, setShowNotes] = useState<Set<string>>(new Set());

  const done = w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.completed).length, 0);
  const total = w.exercises.reduce((a, e) => a + e.sets.length, 0);

  const patchSet = (weId: string, setId: string, patch: Partial<LoggedSet>) =>
    mutate(w.id, (x) => {
      const s = x.exercises.find((e) => e.id === weId)?.sets.find((s) => s.id === setId);
      if (s) Object.assign(s, patch);
    });

  async function toggleSet(we: WorkoutExercise, set: LoggedSet, index: number) {
    unlockAudio();
    const ex = exMap?.get(we.exerciseId);
    const prev = prevFor(prevMap?.get(we.exerciseId), we.sets, index);
    if (set.completed) {
      haptic(5);
      await patchSet(we.id, set.id, { completed: false, completedAt: undefined });
      await db.personalRecords.where('workoutId').equals(w.id).filter((p) => p.setId === set.id).delete();
      return;
    }
    // Fill empty fields from the placeholders (previous session / routine target).
    const filled: Partial<LoggedSet> = {};
    if (ex?.logType === 'duration') {
      const d = set.durationSec ?? prev?.durationSec;
      if (!d) { haptic([30, 40, 30]); return; }
      filled.durationSec = d;
    } else {
      const reps = set.reps ?? prev?.reps ?? set.targetReps;
      if (!reps) { haptic([30, 40, 30]); return; }
      filled.reps = reps;
      if (ex?.logType !== 'reps') filled.weightKg = set.weightKg ?? prev?.weightKg ?? (ex?.logType === 'weightReps' && ex.equipment !== 'bodyweight' ? undefined : 0);
    }
    const ts = Date.now();
    const updated = await mutate(w.id, (x) => {
      const xe = x.exercises.find((e) => e.id === we.id);
      const s = xe?.sets.find((s) => s.id === set.id);
      if (!s || !xe) return;
      Object.assign(s, filled, { completed: true, completedAt: ts });
      if (xe.restSec > 0) x.restTimer = { endsAt: ts + xe.restSec * 1000, totalSec: xe.restSec };
    });
    haptic(15);
    playTick();
    if (!updated) return;
    const xe = updated.exercises.find((e) => e.id === we.id)!;
    const s = xe.sets.find((s) => s.id === set.id)!;
    const hits = await checkSetForPrs(updated, xe, s);
    if (hits.length) emitPr({ exerciseName: ex?.name ?? 'Exercise', hits });
  }

  async function addSet(we: WorkoutExercise) {
    haptic(8);
    await mutate(w.id, (x) => {
      const xe = x.exercises.find((e) => e.id === we.id);
      if (!xe) return;
      const last = xe.sets[xe.sets.length - 1];
      xe.sets.push(newSet(last?.type === 'warmup' ? 'normal' : (last?.type ?? 'normal'), { weightKg: last?.weightKg, reps: last?.reps, durationSec: last?.durationSec, targetReps: last?.targetReps }));
    });
  }

  async function addWarmups(we: WorkoutExercise) {
    const prev = prevMap?.get(we.exerciseId);
    const working = Math.max(...we.sets.filter((s) => s.type !== 'warmup').map((s) => s.weightKg ?? 0), ...(prev ?? []).filter((s) => s.type !== 'warmup').map((s) => s.weightKg ?? 0), 0);
    if (!working) return;
    const plates = unit === 'kg' ? settings.platesKg : settings.platesLb;
    const ladder = warmupSets(toDisplay(working, unit), barFor(settings), plates);
    await mutate(w.id, (x) => {
      const xe = x.exercises.find((e) => e.id === we.id);
      if (!xe) return;
      xe.sets = xe.sets.filter((s) => s.type !== 'warmup' || s.completed);
      xe.sets.unshift(...ladder.map((l) => newSet('warmup', { weightKg: fromDisplay(l.weight, unit), reps: l.reps })));
    });
  }

  // Tick a set handed over from the week-plan day screen, once the data it needs has loaded.
  const ticked = useRef(false);
  useEffect(() => {
    if (!autoTick || ticked.current || !exMap || !prevMap) return;
    ticked.current = true;
    const we = w.exercises[autoTick.ex];
    const set = we?.sets[autoTick.set];
    if (we && set && !set.completed) void toggleSet(we, set, autoTick.set);
    onAutoTicked?.();
  }, [autoTick, exMap, prevMap]); // eslint-disable-line react-hooks/exhaustive-deps

  const menuWe = w.exercises.find((e) => e.id === exMenu);
  const menuSet = setMenu ? w.exercises.find((e) => e.id === setMenu.weId)?.sets.find((s) => s.id === setMenu.setId) : undefined;

  return (
    <div className="anim-page pb-44">
      <header className="pt-safe px-5 sticky top-0 z-20 bg-bg/90 backdrop-blur-xl border-b border-line">
        <div className="flex items-center justify-between min-h-12 gap-3">
          <button className="flex items-center gap-2 min-h-11 text-accent" onClick={() => setRenaming(true)}>
            <IconTimer size={20} />
            <span className="text-[17px] font-bold tnum">{formatDuration(now - w.startedAt)}</span>
          </button>
          <div className="text-muted text-[13px] tnum">{done}/{total} sets</div>
          <Button className="min-h-10 h-10 px-4 text-[15px]" onClick={() => setFinishing(true)}>Finish</Button>
        </div>
      </header>

      <div className="px-5">
        <button className="text-left mt-4" onClick={() => setRenaming(true)}>
          <h1 className="text-[28px] font-extrabold tracking-tight leading-tight">{w.name}</h1>
        </button>
        {w.notes && <div className="text-muted text-[14px] mt-1">{w.notes}</div>}

        {w.exercises.length === 0 && (
          <div className="text-center text-muted py-12 text-[15px]">Add your first exercise to get going.</div>
        )}

        {w.exercises.map((we) => {
          const ex = exMap?.get(we.exerciseId);
          const prev = prevMap?.get(we.exerciseId);
          const logType = ex?.logType ?? 'weightReps';
          const showWeight = logType === 'weightReps' || logType === 'assisted';
          const showReps = logType !== 'duration';
          let n = 0;
          return (
            <section key={we.id} className="mt-6">
              <div className="flex items-center gap-3">
                <button onClick={() => ex && setInfo(ex)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                  {ex && <MuscleBadge muscle={ex.primaryMuscle} size={38} />}
                  <div className="min-w-0">
                    <div className="text-[17px] font-bold text-accent truncate">{ex?.name ?? 'Exercise'}</div>
                    <div className="text-muted text-[12px] flex items-center gap-1"><IconTimer size={12} />{we.restSec ? formatTime(we.restSec) : 'No rest timer'}</div>
                  </div>
                </button>
                <button className="press h-11 w-11 flex items-center justify-center text-muted" aria-label="Exercise options" onClick={() => setExMenu(we.id)}><IconMore /></button>
              </div>

              {(we.notes || showNotes.has(we.id)) && (
                <textarea
                  defaultValue={we.notes}
                  placeholder="Notes for this exercise"
                  rows={2}
                  onBlur={(e) => mutate(w.id, (x) => { const xe = x.exercises.find((y) => y.id === we.id); if (xe) xe.notes = e.target.value; })}
                  className="mt-2 w-full rounded-xl bg-surface p-3 text-[14px] outline-none border border-line"
                />
              )}

              <div className="mt-2 grid items-center gap-x-2 text-[11px] font-bold uppercase tracking-wider text-muted px-1"
                style={{ gridTemplateColumns: `34px 1fr ${showWeight ? '68px ' : ''}${showReps ? '56px ' : '76px '}${showReps ? '42px ' : ''}44px` }}>
                <div className="text-center">Set</div>
                <div>Previous</div>
                {showWeight && <div className="text-center">{logType === 'assisted' ? `-${unit}` : unit}</div>}
                {showReps ? <div className="text-center">Reps</div> : <div className="text-center">Time</div>}
                {showReps && <div className="text-center">RPE</div>}
                <div />
              </div>

              <div className="mt-1 space-y-1">
                {we.sets.map((s, i) => {
                  const st = SET_STYLE[s.type];
                  if (s.type !== 'warmup') n++;
                  const p = prevFor(prev, we.sets, i);
                  return (
                    <div key={s.id}
                      className={`grid items-center gap-x-2 rounded-xl px-1 py-1 transition-colors ${s.completed ? 'bg-accent/12' : ''}`}
                      style={{ gridTemplateColumns: `34px 1fr ${showWeight ? '68px ' : ''}${showReps ? '56px ' : '76px '}${showReps ? '42px ' : ''}44px` }}>
                      <button aria-label="Set type" onClick={() => setSetMenu({ weId: we.id, setId: s.id })}
                        className={`h-10 rounded-[10px] bg-surface-2 font-extrabold tnum text-[15px] ${st.cls}`}>
                        {st.label || n}
                      </button>
                      <button className="text-left text-muted text-[13px] tnum truncate h-10" onClick={() => p && patchSet(we.id, s.id, { weightKg: p.weightKg, reps: p.reps, durationSec: p.durationSec })}>
                        {prevLabel(p, ex, unit)}
                      </button>
                      {showWeight && (
                        <NumInput ariaLabel="Weight" decimal value={s.weightKg !== undefined ? toDisplay(s.weightKg, unit) : undefined}
                          placeholder={p?.weightKg !== undefined ? String(toDisplay(p.weightKg, unit)) : ''}
                          onCommit={(v) => patchSet(we.id, s.id, { weightKg: v === undefined ? undefined : fromDisplay(v, unit) })} />
                      )}
                      {showReps ? (
                        <NumInput ariaLabel="Reps" value={s.reps} placeholder={String(p?.reps ?? s.targetReps ?? '')}
                          onCommit={(v) => patchSet(we.id, s.id, { reps: v })} />
                      ) : (
                        <NumInput ariaLabel="Time" time value={s.durationSec} placeholder={formatTime(p?.durationSec) || '0:30'}
                          onCommit={(v) => patchSet(we.id, s.id, { durationSec: v })} />
                      )}
                      {showReps && (
                        <button aria-label="RPE" onClick={() => setRpeFor({ weId: we.id, setId: s.id })}
                          className={`h-10 rounded-[10px] bg-surface-2 text-[13px] font-semibold tnum ${s.rpe ? 'text-fg' : 'text-muted/60'}`}>
                          {s.rpe ?? '–'}
                        </button>
                      )}
                      <button aria-label={s.completed ? 'Mark set not done' : 'Complete set'} onClick={() => toggleSet(we, s, i)}
                        className={`press h-10 w-11 rounded-[10px] flex items-center justify-center ${s.completed ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}>
                        <IconCheck size={20} strokeWidth={3} />
                      </button>
                    </div>
                  );
                })}
              </div>
              <button onClick={() => addSet(we)} className="press mt-2 w-full h-11 rounded-xl bg-surface text-[15px] font-semibold flex items-center justify-center gap-1 border border-line">
                <IconPlus size={18} />Add set
              </button>
            </section>
          );
        })}

        <Button block className="mt-8 h-14" onClick={() => { setPicked([]); setAdding(true); }}>Add exercises</Button>
        <Button block variant="danger" className="mt-3" onClick={() => setDiscarding(true)}>Discard workout</Button>
      </div>

      {/* Add exercises */}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add exercises" tall
        right={<Button className="min-h-9 h-9 px-4 text-[14px]" disabled={!picked.length} onClick={async () => { await addExercises(w.id, picked); setAdding(false); }}>Add{picked.length ? ` (${picked.length})` : ''}</Button>}>
        <ExerciseList multi selected={new Set(picked.map((p) => p.id))}
          onSelect={(e) => setPicked((cur) => cur.some((c) => c.id === e.id) ? cur.filter((c) => c.id !== e.id) : [...cur, e])} />
      </Sheet>

      {/* Set type menu */}
      <Sheet open={!!menuSet} onClose={() => setSetMenu(null)} title="Set type">
        <div className="space-y-2">
          {(Object.keys(SET_STYLE) as SetType[]).map((t) => (
            <button key={t} onClick={async () => { await patchSet(setMenu!.weId, setMenu!.setId, { type: t }); setSetMenu(null); }}
              className={`press w-full flex items-center gap-3 h-13 min-h-12 px-4 rounded-xl ${menuSet?.type === t ? 'bg-accent/15' : 'bg-surface-2'}`}>
              <span className={`w-6 font-extrabold ${SET_STYLE[t].cls}`}>{SET_STYLE[t].label || '1'}</span>
              <span className="font-semibold">{SET_STYLE[t].name}</span>
            </button>
          ))}
          <Button block variant="danger" className="mt-2" onClick={async () => {
            const { weId, setId } = setMenu!;
            await mutate(w.id, (x) => { const xe = x.exercises.find((e) => e.id === weId); if (xe) xe.sets = xe.sets.filter((s) => s.id !== setId); });
            await db.personalRecords.where('workoutId').equals(w.id).filter((p) => p.setId === setId).delete();
            setSetMenu(null);
          }}>Delete set</Button>
        </div>
      </Sheet>

      {/* RPE */}
      <Sheet open={!!rpeFor} onClose={() => setRpeFor(null)} title="Rate of perceived exertion">
        <div className="text-muted text-[14px] -mt-1 mb-4">10 = nothing left, 9 = one more rep, 8 = two more.</div>
        <div className="grid grid-cols-3 gap-2">
          {RPE_OPTIONS.map((r) => (
            <button key={r} onClick={async () => { await patchSet(rpeFor!.weId, rpeFor!.setId, { rpe: r }); setRpeFor(null); }}
              className="press h-14 rounded-xl bg-surface-2 text-[18px] font-bold tnum">{r}</button>
          ))}
        </div>
        <Button block variant="secondary" className="mt-3" onClick={async () => { await patchSet(rpeFor!.weId, rpeFor!.setId, { rpe: undefined }); setRpeFor(null); }}>Clear</Button>
      </Sheet>

      {/* Exercise menu */}
      <Sheet open={!!menuWe} onClose={() => setExMenu(null)} title={menuWe ? exMap?.get(menuWe.exerciseId)?.name : ''}>
        {menuWe && (
          <div>
            <div className="text-[13px] font-bold uppercase tracking-[.08em] text-muted mb-2">Rest timer</div>
            <div className="flex flex-wrap gap-2">
              {REST_OPTIONS.map((r) => (
                <button key={r} onClick={() => mutate(w.id, (x) => { const xe = x.exercises.find((e) => e.id === menuWe.id); if (xe) xe.restSec = r; })}
                  className={`press h-10 px-3 rounded-full text-[14px] font-semibold border ${menuWe.restSec === r ? 'bg-accent text-accent-ink border-accent' : 'bg-surface-2 border-line'}`}>
                  {r === 0 ? 'Off' : formatTime(r)}
                </button>
              ))}
            </div>
            <div className="space-y-2 mt-5">
              <MenuItem icon={<IconNote />} label="Add a note" onClick={() => { setShowNotes(new Set(showNotes).add(menuWe.id)); setExMenu(null); }} />
              {exMap?.get(menuWe.exerciseId)?.logType === 'weightReps' && (
                <MenuItem label="Add warm-up sets" onClick={async () => { await addWarmups(menuWe); setExMenu(null); }} />
              )}
              <MenuItem label="Move up" onClick={() => mutate(w.id, (x) => { const i = x.exercises.findIndex((e) => e.id === menuWe.id); if (i > 0) [x.exercises[i - 1], x.exercises[i]] = [x.exercises[i], x.exercises[i - 1]]; })} />
              <MenuItem label="Move down" onClick={() => mutate(w.id, (x) => { const i = x.exercises.findIndex((e) => e.id === menuWe.id); if (i >= 0 && i < x.exercises.length - 1) [x.exercises[i + 1], x.exercises[i]] = [x.exercises[i], x.exercises[i + 1]]; })} />
              <Button block variant="danger" onClick={async () => {
                await mutate(w.id, (x) => { x.exercises = x.exercises.filter((e) => e.id !== menuWe.id); });
                setExMenu(null);
              }}>Remove exercise</Button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet open={!!info} onClose={() => setInfo(null)} title={info?.name}>{info && <ExerciseDetail ex={info} />}</Sheet>

      {/* Rename */}
      <Sheet open={renaming} onClose={() => setRenaming(false)} title="Workout details">
        <label className="text-[13px] font-bold uppercase tracking-[.08em] text-muted">Name</label>
        <input defaultValue={w.name} className="mt-2 w-full h-12 rounded-xl bg-surface-2 px-4 outline-none"
          onBlur={(e) => e.target.value.trim() && mutate(w.id, (x) => { x.name = e.target.value.trim(); })} />
        <label className="block mt-4 text-[13px] font-bold uppercase tracking-[.08em] text-muted">Notes</label>
        <textarea defaultValue={w.notes} rows={3} className="mt-2 w-full rounded-xl bg-surface-2 p-4 outline-none"
          onBlur={(e) => mutate(w.id, (x) => { x.notes = e.target.value; })} />
        <Button block className="mt-4" onClick={() => setRenaming(false)}>Done</Button>
      </Sheet>

      {/* Finish */}
      <Sheet open={finishing} onClose={() => setFinishing(false)} title="Finish workout?">
        <FinishBody w={w} done={done} total={total} onCancel={() => setFinishing(false)}
          onFinish={async () => { const f = await finishWorkout(w.id); setFinishing(false); haptic([20, 60, 20]); if (f) nav(`/summary/${f.id}`, { replace: true }); }} />
      </Sheet>

      <Sheet open={discarding} onClose={() => setDiscarding(false)} title="Discard this workout?">
        <div className="text-muted text-[15px]">Everything you logged in this session will be deleted. This can't be undone.</div>
        <div className="flex gap-3 mt-5">
          <Button variant="secondary" className="flex-1" onClick={() => setDiscarding(false)}>Keep going</Button>
          <Button variant="danger" className="flex-1" onClick={async () => { await discardWorkout(w.id); setDiscarding(false); }}>Discard</Button>
        </div>
      </Sheet>
    </div>
  );
}

function FinishBody({ done, total, onFinish, onCancel }: { w: Workout; done: number; total: number; onFinish: () => void; onCancel: () => void }) {
  const skipped = total - done;
  return (
    <div>
      <div className="text-muted text-[15px]">
        {done === 0 ? 'You haven\'t completed any sets yet. Finishing will save an empty workout.' :
          skipped > 0 ? `${skipped} unfinished ${skipped === 1 ? 'set' : 'sets'} will be dropped. ${done} completed ${done === 1 ? 'set' : 'sets'} will be saved.` :
            `All ${done} sets done. Nice work.`}
      </div>
      <div className="flex gap-3 mt-5">
        <Button variant="secondary" className="flex-1" onClick={onCancel}>Keep going</Button>
        <Button className="flex-1" disabled={done === 0} onClick={onFinish}>Finish</Button>
      </div>
    </div>
  );
}

function MenuItem({ icon, label, onClick }: { icon?: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="press w-full flex items-center gap-3 min-h-12 px-4 rounded-xl bg-surface-2 font-semibold text-left">
      {icon && <span className="text-accent">{icon}</span>}{label}
    </button>
  );
}

