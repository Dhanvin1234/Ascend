import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db } from '../db/db';
import type { Exercise, Routine, RoutineExercise, SetType } from '../db/types';
import { useSettings } from '../hooks/useSettings';
import { uid } from '../lib/id';
import { nextOrder, saveRoutine, deleteRoutine } from '../lib/routines';
import { fromDisplay, toDisplay } from '../lib/calc/units';
import { ExerciseList, MuscleBadge } from '../components/ExerciseList';
import { NumInput, formatTime } from '../components/NumInput';
import { Sheet } from '../components/Sheet';
import { Sortable } from '../components/Sortable';
import { Button, Chip, Page } from '../components/ui';
import { IconClose, IconPlus } from '../components/Icons';

const REST = [0, 30, 60, 90, 120, 150, 180, 240, 300];
const TYPE_LABEL: Record<SetType, string> = { warmup: 'W', normal: '', drop: 'D', failure: 'F' };
const TYPE_CLS: Record<SetType, string> = { warmup: 'text-warn', normal: 'text-fg', drop: 'text-info', failure: 'text-danger' };
const NEXT_TYPE: Record<SetType, SetType> = { normal: 'warmup', warmup: 'drop', drop: 'failure', failure: 'normal' };

type Item = RoutineExercise & { key: string };

export default function RoutineEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { unit, defaultRestSec } = useSettings();
  const folders = useLiveQuery(() => db.folders.orderBy('order').toArray(), []) ?? [];
  const exMap = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);
  const [r, setR] = useState<Routine | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Exercise[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isNew = id === 'new';

  useEffect(() => {
    (async () => {
      const existing = isNew ? undefined : await db.routines.get(id!);
      const base: Routine = existing ?? { id: uid(), name: '', notes: '', order: await nextOrder(), folderId: params.get('folder') || undefined, exercises: [] };
      setR(base);
      setItems(base.exercises.map((e) => ({ ...structuredClone(e), key: uid() })));
    })();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return null;
  const update = (key: string, fn: (it: Item) => void) => setItems((cur) => cur.map((it) => { if (it.key !== key) return it; const c = structuredClone(it); fn(c); return c; }));

  async function save() {
    await saveRoutine({ ...r!, name: r!.name.trim() || 'New routine', exercises: items.map(({ key: _k, ...e }) => { void _k; return e; }) });
    nav(-1);
  }

  return (
    <Page
      back="Cancel"
      title={isNew ? 'New routine' : 'Edit routine'}
      right={<Button className="min-h-9 h-9 px-4 text-[15px]" onClick={save} disabled={!r.name.trim()}>Save</Button>}
    >
      <input value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="Routine name"
        className="w-full h-12 rounded-xl bg-surface-2 px-4 outline-none text-[17px] font-semibold" aria-label="Routine name" />
      <textarea value={r.notes} onChange={(e) => setR({ ...r, notes: e.target.value })} placeholder="Notes (optional)" rows={2}
        className="mt-3 w-full rounded-xl bg-surface-2 p-4 outline-none text-[15px]" />
      <div className="text-[13px] font-bold uppercase tracking-[.08em] text-muted mt-4 mb-2">Folder</div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
        <Chip active={!r.folderId} onClick={() => setR({ ...r, folderId: undefined })}>None</Chip>
        {folders.map((f) => <Chip key={f.id} active={r.folderId === f.id} onClick={() => setR({ ...r, folderId: f.id })}>{f.name}</Chip>)}
      </div>

      <div className="text-[13px] font-bold uppercase tracking-[.08em] text-muted mt-6 mb-2">Exercises</div>
      <Sortable
        items={items}
        keyOf={(i) => i.key}
        onReorder={setItems}
        render={(it, handle) => {
          const ex = exMap?.get(it.exerciseId);
          const showW = ex?.logType === 'weightReps' || ex?.logType === 'assisted';
          let n = 0;
          return (
            <div className="rounded-[20px] bg-surface border border-line p-3">
              <div className="flex items-center gap-2">
                {handle}
                {ex && <MuscleBadge muscle={ex.primaryMuscle} size={34} />}
                <div className="flex-1 min-w-0 font-bold truncate">{ex?.name}</div>
                <button aria-label="Remove exercise" className="h-11 w-11 flex items-center justify-center text-muted" onClick={() => setItems(items.filter((x) => x.key !== it.key))}><IconClose size={20} /></button>
              </div>
              <div className="mt-2 grid gap-2 text-[11px] font-bold uppercase tracking-wider text-muted px-1" style={{ gridTemplateColumns: `40px 1fr ${showW ? '1fr ' : ''}36px` }}>
                <div className="text-center">Set</div><div className="text-center">{ex?.logType === 'duration' ? 'Seconds' : 'Target reps'}</div>{showW && <div className="text-center">{unit} (opt.)</div>}<div />
              </div>
              <div className="space-y-1.5 mt-1">
                {it.sets.map((s, si) => {
                  if (s.type !== 'warmup') n++;
                  return (
                    <div key={si} className="grid gap-2 items-center" style={{ gridTemplateColumns: `40px 1fr ${showW ? '1fr ' : ''}36px` }}>
                      <button aria-label="Set type" onClick={() => update(it.key, (c) => { c.sets[si].type = NEXT_TYPE[s.type]; })}
                        className={`h-10 rounded-[10px] bg-surface-2 font-extrabold ${TYPE_CLS[s.type]}`}>{TYPE_LABEL[s.type] || n}</button>
                      <NumInput ariaLabel="Target reps" value={s.targetReps} onCommit={(v) => update(it.key, (c) => { c.sets[si].targetReps = v; })} />
                      {showW && <NumInput ariaLabel="Target weight" decimal value={s.targetWeightKg !== undefined ? toDisplay(s.targetWeightKg, unit) : undefined}
                        onCommit={(v) => update(it.key, (c) => { c.sets[si].targetWeightKg = v === undefined ? undefined : fromDisplay(v, unit); })} />}
                      <button aria-label="Remove set" className="h-10 flex items-center justify-center text-muted" onClick={() => update(it.key, (c) => { c.sets.splice(si, 1); })}><IconClose size={16} /></button>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <button className="press flex-1 h-10 rounded-xl bg-surface-2 text-[14px] font-semibold flex items-center justify-center gap-1"
                  onClick={() => update(it.key, (c) => { const last = c.sets[c.sets.length - 1]; c.sets.push({ type: last?.type === 'warmup' || !last ? 'normal' : last.type, targetReps: last?.targetReps, targetWeightKg: last?.targetWeightKg }); })}>
                  <IconPlus size={16} />Set
                </button>
                <select aria-label="Rest time" value={it.restSec} onChange={(e) => update(it.key, (c) => { c.restSec = Number(e.target.value); })}
                  className="h-10 rounded-xl bg-surface-2 px-3 text-[14px] font-semibold outline-none">
                  {REST.map((x) => <option key={x} value={x}>{x ? `Rest ${formatTime(x)}` : 'No rest'}</option>)}
                </select>
              </div>
            </div>
          );
        }}
      />
      <Button block variant="secondary" className="mt-4 flex items-center justify-center gap-2" onClick={() => { setPicked([]); setPicking(true); }}><IconPlus size={18} />Add exercises</Button>
      {!isNew && <Button block variant="danger" className="mt-3" onClick={() => setConfirmDelete(true)}>Delete routine</Button>}

      <Sheet open={picking} onClose={() => setPicking(false)} title="Add exercises" tall
        right={<Button className="min-h-9 h-9 px-4 text-[14px]" disabled={!picked.length} onClick={() => {
          setItems([...items, ...picked.map((e) => ({ key: uid(), exerciseId: e.id, restSec: defaultRestSec, sets: [1, 2, 3].map(() => ({ type: 'normal' as SetType, targetReps: e.logType === 'duration' ? undefined : 10 })) }))]);
          setPicking(false);
        }}>Add{picked.length ? ` (${picked.length})` : ''}</Button>}>
        <ExerciseList multi selected={new Set(picked.map((p) => p.id))} onSelect={(e) => setPicked((c) => c.some((x) => x.id === e.id) ? c.filter((x) => x.id !== e.id) : [...c, e])} />
      </Sheet>
      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this routine?">
        <div className="text-muted">Past workouts started from it stay in your history.</div>
        <div className="flex gap-3 mt-5">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={async () => { await deleteRoutine(r.id); nav(-1); }}>Delete</Button>
        </div>
      </Sheet>
    </Page>
  );
}
