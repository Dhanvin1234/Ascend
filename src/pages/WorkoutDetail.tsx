import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import type { Workout } from '../db/types';
import { useSettings } from '../hooks/useSettings';
import { formatDurationWords } from '../lib/calc/dates';
import { formatWeight, fromDisplay, toDisplay } from '../lib/calc/units';
import { workoutVolumeKg, completedSetCount } from '../lib/calc/volume';
import { deleteWorkout, recomputeAllPrs } from '../lib/workout';
import { routineFromWorkout } from '../lib/routines';
import { NumInput, formatTime } from '../components/NumInput';
import { Sheet } from '../components/Sheet';
import { Button, Card, Page } from '../components/ui';
import { IconClose, IconTrophy } from '../components/Icons';
import { ShareButton } from '../components/ShareCard';

const TYPE_LABEL = { warmup: 'W', normal: '', drop: 'D', failure: 'F' } as const;
const TYPE_CLS = { warmup: 'text-warn', normal: 'text-fg', drop: 'text-info', failure: 'text-danger' } as const;

export default function WorkoutDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { unit } = useSettings();
  const saved = useLiveQuery(() => db.workouts.get(id!), [id]);
  const prs = useLiveQuery(() => db.personalRecords.where('workoutId').equals(id!).toArray(), [id]) ?? [];
  const exMap = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);
  const [draft, setDraft] = useState<Workout | null>(null);
  const [confirm, setConfirm] = useState(false);
  if (!saved) return <Page back="History"><div /></Page>;
  const w = draft ?? saved;
  const editing = !!draft;
  const edit = (fn: (x: Workout) => void) => setDraft((d) => { const c = structuredClone(d ?? saved); fn(c); return c; });
  const prSets = new Map<string, string[]>();
  for (const p of prs) prSets.set(p.setId, [...(prSets.get(p.setId) ?? []), p.type === 'e1rm' ? '1RM' : p.type === 'weight' ? 'Weight' : p.type === 'volume' ? 'Volume' : 'Reps']);

  return (
    <Page back={editing ? false : 'History'}
      right={editing ? (
        <>
          <Button variant="ghost" className="min-h-9 h-9 px-3" onClick={() => setDraft(null)}>Cancel</Button>
          <Button className="min-h-9 h-9 px-4 text-[15px]" onClick={async () => {
            const clean = structuredClone(draft!);
            clean.exercises = clean.exercises.filter((e) => e.sets.length);
            await db.workouts.put(clean); await recomputeAllPrs(); setDraft(null);
          }}>Save</Button>
        </>
      ) : <Button variant="ghost" className="min-h-9 h-9 px-3" onClick={() => setDraft(structuredClone(saved))}>Edit</Button>}>
      {editing ? (
        <input value={w.name} onChange={(e) => edit((x) => { x.name = e.target.value; })} aria-label="Workout name"
          className="w-full h-12 rounded-xl bg-surface-2 px-4 outline-none text-[20px] font-bold mt-1" />
      ) : <h1 className="text-[30px] font-extrabold tracking-tight leading-tight">{w.name}</h1>}
      <div className="text-muted mt-1">{new Date(w.startedAt).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}</div>
      <div className="grid grid-cols-3 gap-3 mt-4">
        {[['Duration', formatDurationWords((w.endedAt ?? w.startedAt) - w.startedAt)], ['Volume', formatWeight(workoutVolumeKg(w), unit)], ['Sets', String(completedSetCount(w))]].map(([l, v]) => (
          <Card key={l} className="text-center px-2"><div className="text-[17px] font-extrabold tnum">{v}</div><div className="text-muted text-[11px] uppercase tracking-wider font-semibold mt-1">{l}</div></Card>
        ))}
      </div>
      {w.notes && <div className="mt-4 text-[15px] text-muted">{w.notes}</div>}

      {w.exercises.map((we) => {
        const ex = exMap?.get(we.exerciseId);
        let n = 0;
        return (
          <Card key={we.id} className="mt-4">
            <div className="font-bold text-accent text-[17px]">{ex?.name}</div>
            {we.notes && <div className="text-muted text-[13px] mt-0.5">{we.notes}</div>}
            <div className="mt-2 space-y-1">
              {we.sets.map((s, si) => {
                if (s.type !== 'warmup') n++;
                const pr = prSets.get(s.id);
                return (
                  <div key={s.id} className="flex items-center gap-3 min-h-9">
                    <span className={`w-6 text-center font-extrabold tnum ${TYPE_CLS[s.type]}`}>{TYPE_LABEL[s.type] || n}</span>
                    {editing && ex?.logType !== 'duration' ? (
                      <div className="flex-1 flex items-center gap-2">
                        {ex?.logType !== 'reps' && <div className="w-20"><NumInput ariaLabel="Weight" decimal value={s.weightKg !== undefined ? toDisplay(s.weightKg, unit) : undefined}
                          onCommit={(v) => edit((x) => { x.exercises.find((e) => e.id === we.id)!.sets[si].weightKg = v === undefined ? undefined : fromDisplay(v, unit); })} /></div>}
                        <span className="text-muted">×</span>
                        <div className="w-16"><NumInput ariaLabel="Reps" value={s.reps}
                          onCommit={(v) => edit((x) => { x.exercises.find((e) => e.id === we.id)!.sets[si].reps = v; })} /></div>
                        <button aria-label="Delete set" className="ml-auto h-10 w-10 flex items-center justify-center text-muted"
                          onClick={() => edit((x) => { const e = x.exercises.find((e) => e.id === we.id)!; e.sets.splice(si, 1); })}><IconClose size={18} /></button>
                      </div>
                    ) : (
                      <span className="flex-1 tnum text-[15px]">
                        {ex?.logType === 'duration' ? formatTime(s.durationSec) : s.weightKg ? `${formatWeight(s.weightKg, unit)} × ${s.reps}` : `${s.reps} reps`}
                        {s.rpe ? <span className="text-muted"> @ RPE {s.rpe}</span> : null}
                      </span>
                    )}
                    {pr && !editing && <span className="inline-flex items-center gap-1 text-accent text-[12px] font-bold"><IconTrophy size={13} />{pr.join(' · ')}</span>}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}

      {!editing && (
        <div className="mt-6 space-y-3">
          <ShareButton workoutId={w.id} />
          <Button block variant="secondary" onClick={async () => { const r = await routineFromWorkout(w); nav(`/routine/${r.id}`); }}>Save as routine</Button>
          <Button block variant="danger" onClick={() => setConfirm(true)}>Delete workout</Button>
        </div>
      )}
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Delete this workout?">
        <div className="text-muted">It will be removed from your history, charts and records. This can't be undone.</div>
        <div className="flex gap-3 mt-5">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={async () => { await deleteWorkout(w.id); await recomputeAllPrs(); nav(-1); }}>Delete</Button>
        </div>
      </Sheet>
    </Page>
  );
}
