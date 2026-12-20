import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../db/db';
import { DAY_NAMES, createEmptyRoutine, saveCustomSplit } from '../lib/weekPlan';
import { haptic } from '../lib/haptics';
import { IconPlus } from './Icons';

const QUICK = ['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Chest', 'Back', 'Arms', 'Shoulders', 'Full Body', 'Cardio'];

/** Build your own split: pick a workout (or rest) for each day, or create new workouts by name. */
export function CustomSplitEditor({ initial, onSaved, saveLabel = 'Save my split' }: {
  initial?: { id?: string; name: string; days: (string | null)[] };
  onSaved: (name: string) => void;
  saveLabel?: string;
}) {
  const routines = useLiveQuery(() => db.routines.orderBy('order').toArray(), []) ?? [];
  const [name, setName] = useState(initial?.name ?? 'My split');
  const [days, setDays] = useState<(string | null)[]>(initial?.days ?? Array(7).fill(null));
  const [creatingFor, setCreatingFor] = useState<number | null>(null);
  const [newName, setNewName] = useState('');

  async function create(day: number, label: string) {
    const existing = routines.find((r) => r.name.toLowerCase() === label.trim().toLowerCase() && r.exercises.length === 0);
    const id = existing?.id ?? (await createEmptyRoutine(label));
    setDays((d) => d.map((x, k) => (k === day ? id : x)));
    setCreatingFor(null);
    setNewName('');
  }

  return (
    <div>
      <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Split name" placeholder="Split name"
        className="w-full h-12 rounded-xl bg-surface-2 px-4 outline-none text-[17px] font-bold mb-3" />
      <div className="space-y-2">
        {DAY_NAMES.map((d, i) => (
          <div key={d} className="rounded-2xl bg-surface-2 px-3 py-2">
            <div className="flex items-center gap-3">
              <span className={`w-11 text-[13px] font-extrabold uppercase ${days[i] ? 'text-accent' : 'text-muted'}`}>{d.slice(0, 3)}</span>
              <select aria-label={`${d} workout`} value={days[i] ?? ''} onChange={(e) => {
                const v = e.target.value;
                if (v === '__new') { setCreatingFor(i); return; }
                haptic(5);
                setDays((cur) => cur.map((x, k) => (k === i ? v || null : x)));
              }} className="flex-1 h-11 rounded-xl bg-surface px-3 font-semibold outline-none appearance-none">
                <option value="">Rest</option>
                {routines.map((r) => <option key={r.id} value={r.id}>{r.name}{r.exercises.length ? '' : ' (empty)'}</option>)}
                <option value="__new">＋ New workout…</option>
              </select>
            </div>
            {creatingFor === i && (
              <div className="mt-2 pl-14">
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {QUICK.map((q) => <button key={q} onClick={() => create(i, q)} className="press h-8 px-3 rounded-full bg-surface text-[13px] font-semibold">{q}</button>)}
                </div>
                <div className="flex gap-2">
                  <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Or type a name" aria-label="New workout name"
                    className="flex-1 h-10 rounded-xl bg-surface px-3 outline-none" onKeyDown={(e) => { if (e.key === 'Enter' && newName.trim()) void create(i, newName); }} />
                  <button disabled={!newName.trim()} onClick={() => create(i, newName)} className="press h-10 px-3 rounded-xl bg-accent text-accent-ink font-bold disabled:opacity-40"><IconPlus size={18} /></button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="text-muted text-[13px] mt-3">New workouts start empty. Open that day to add exercises, weights and reps.</div>
      <button disabled={!days.some(Boolean)} onClick={async () => { const e = await saveCustomSplit({ id: initial?.id, name, days }); haptic(12); onSaved(e.name); }}
        className="press mt-4 w-full h-14 rounded-2xl bg-accent text-accent-ink text-[17px] font-extrabold disabled:opacity-35">{saveLabel} · {days.filter(Boolean).length} days</button>
    </div>
  );
}
