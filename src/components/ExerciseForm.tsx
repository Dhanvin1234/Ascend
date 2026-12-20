import { useState } from 'react';
import { db } from '../db/db';
import type { Equipment, Exercise, LogType, Muscle } from '../db/types';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/exercises';
import { uid } from '../lib/id';
import { Button, Chip } from './ui';
import { EQUIPMENT_FILTERS, MUSCLE_FILTERS } from './ExerciseList';

const LOG_TYPES: { v: LogType; label: string }[] = [
  { v: 'weightReps', label: 'Weight & reps' },
  { v: 'reps', label: 'Reps only' },
  { v: 'duration', label: 'Time' },
  { v: 'assisted', label: 'Assisted' },
];

export function ExerciseForm({ initial, onDone }: { initial?: Exercise; onDone: (ex: Exercise) => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [primary, setPrimary] = useState<Muscle>(initial?.primaryMuscle ?? 'chest');
  const [secondary, setSecondary] = useState<Muscle[]>(initial?.secondaryMuscles ?? []);
  const [equipment, setEquipment] = useState<Equipment>(initial?.equipment ?? 'barbell');
  const [logType, setLogType] = useState<LogType>(initial?.logType ?? 'weightReps');
  const [notes, setNotes] = useState(initial?.instructions.join('\n') ?? '');

  async function save() {
    const ex: Exercise = {
      id: initial?.id ?? `custom-${uid()}`,
      name: name.trim(),
      primaryMuscle: primary,
      secondaryMuscles: secondary.filter((m) => m !== primary),
      equipment,
      logType,
      instructions: notes.split('\n').map((s) => s.trim()).filter(Boolean),
      isCustom: true,
    };
    await db.exercises.put(ex);
    onDone(ex);
  }

  const label = 'text-[13px] font-bold uppercase tracking-[.08em] text-muted mt-5 mb-2';
  return (
    <div>
      <div className={label}>Name</div>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cable Y-Raise" className="w-full h-12 rounded-xl bg-surface-2 px-4 outline-none" autoFocus />
      <div className={label}>Primary muscle</div>
      <div className="flex flex-wrap gap-2">
        {MUSCLE_FILTERS.map((m) => <Chip key={m} active={primary === m} onClick={() => setPrimary(m)}>{MUSCLE_LABELS[m]}</Chip>)}
      </div>
      <div className={label}>Secondary muscles</div>
      <div className="flex flex-wrap gap-2">
        {MUSCLE_FILTERS.filter((m) => m !== primary).map((m) => (
          <Chip key={m} active={secondary.includes(m)} onClick={() => setSecondary(secondary.includes(m) ? secondary.filter((x) => x !== m) : [...secondary, m])}>{MUSCLE_LABELS[m]}</Chip>
        ))}
      </div>
      <div className={label}>Equipment</div>
      <div className="flex flex-wrap gap-2">
        {EQUIPMENT_FILTERS.map((m) => <Chip key={m} active={equipment === m} onClick={() => setEquipment(m)}>{EQUIPMENT_LABELS[m]}</Chip>)}
      </div>
      <div className={label}>Logged as</div>
      <div className="flex flex-wrap gap-2">
        {LOG_TYPES.map((t) => <Chip key={t.v} active={logType === t.v} onClick={() => setLogType(t.v)}>{t.label}</Chip>)}
      </div>
      <div className={label}>Form notes (one per line)</div>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full rounded-xl bg-surface-2 p-4 outline-none" />
      <Button block className="mt-6" disabled={!name.trim()} onClick={save}>{initial ? 'Save changes' : 'Create exercise'}</Button>
    </div>
  );
}
