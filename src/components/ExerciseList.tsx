import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { db } from '../db/db';
import type { Equipment, Exercise, Muscle } from '../db/types';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/exercises';
import { Chip } from './ui';
import { IconCheck, IconSearch } from './Icons';

export const MUSCLE_FILTERS: Muscle[] = ['chest', 'back', 'lats', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'obliques', 'traps', 'forearms', 'lowerBack', 'adductors', 'abductors', 'neck'];
export const EQUIPMENT_FILTERS: Equipment[] = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'smith', 'ezbar', 'other'];

const MUSCLE_HUE: Record<string, string> = {
  chest: '#FF6B6B', back: '#4FD1C5', lats: '#38B2AC', traps: '#81E6D9', shoulders: '#F6AD55', biceps: '#9F7AEA',
  triceps: '#B794F4', forearms: '#D6BCFA', abs: '#F687B3', obliques: '#FBB6CE', lowerBack: '#68D391', glutes: '#FC8181',
  quads: '#63B3ED', hamstrings: '#4299E1', calves: '#90CDF4', adductors: '#76E4F7', abductors: '#A3BFFA', neck: '#CBD5E0',
};

export function MuscleBadge({ muscle, size = 44 }: { muscle: Muscle; size?: number }) {
  const c = MUSCLE_HUE[muscle] ?? '#888';
  const label = MUSCLE_LABELS[muscle] ?? muscle;
  return (
    <div
      className="shrink-0 rounded-[14px] flex items-center justify-center font-extrabold"
      style={{ width: size, height: size, background: `${c}22`, color: c, fontSize: size * 0.34 }}
      aria-hidden="true"
    >
      {label.slice(0, 2)}
    </div>
  );
}

export function useExercises(): Exercise[] | undefined {
  return useLiveQuery(() => db.exercises.orderBy('name').toArray(), []);
}

interface Props {
  onSelect: (ex: Exercise) => void;
  selected?: Set<string>;
  multi?: boolean;
}

export function ExerciseList({ onSelect, selected, multi }: Props) {
  const all = useExercises();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [equip, setEquip] = useState<Equipment | null>(null);

  const list = useMemo(() => {
    if (!all) return [];
    const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return all.filter((e) => {
      if (muscle && e.primaryMuscle !== muscle && !e.secondaryMuscles.includes(muscle)) return false;
      if (equip && e.equipment !== equip) return false;
      const hay = `${e.name} ${MUSCLE_LABELS[e.primaryMuscle]} ${EQUIPMENT_LABELS[e.equipment]}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    }).sort((a, b) => {
      if (muscle) { const pa = a.primaryMuscle === muscle ? 0 : 1; const pb = b.primaryMuscle === muscle ? 0 : 1; if (pa !== pb) return pa - pb; }
      return a.name.localeCompare(b.name);
    });
  }, [all, q, muscle, equip]);

  return (
    <div>
      <div className="flex items-center gap-2 h-11 rounded-xl bg-surface-2 px-3 text-muted">
        <IconSearch size={18} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search exercises"
          className="flex-1 bg-transparent outline-none text-fg placeholder:text-muted"
          type="search"
          aria-label="Search exercises"
        />
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar mt-3 -mx-5 px-5">
        <Chip active={!muscle} onClick={() => setMuscle(null)}>All muscles</Chip>
        {MUSCLE_FILTERS.map((m) => (
          <Chip key={m} active={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{MUSCLE_LABELS[m]}</Chip>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar mt-2 -mx-5 px-5">
        <Chip active={!equip} onClick={() => setEquip(null)}>All equipment</Chip>
        {EQUIPMENT_FILTERS.map((m) => (
          <Chip key={m} active={equip === m} onClick={() => setEquip(equip === m ? null : m)}>{EQUIPMENT_LABELS[m]}</Chip>
        ))}
      </div>
      <div className="text-muted text-[13px] mt-4 mb-1">{list.length} {list.length === 1 ? "exercise" : "exercises"}</div>
      <ul className="-mx-2">
        {list.map((e) => {
          const isSel = selected?.has(e.id);
          return (
            <li key={e.id}>
              <button
                onClick={() => onSelect(e)}
                className={`press w-full flex items-center gap-3 px-2 py-2 rounded-2xl text-left ${isSel ? 'bg-accent/10' : ''}`}
              >
                <MuscleBadge muscle={e.primaryMuscle} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[16px] truncate">{e.name}</div>
                  <div className="text-muted text-[13px] truncate">
                    {MUSCLE_LABELS[e.primaryMuscle]} · {EQUIPMENT_LABELS[e.equipment]}{e.isCustom ? ' · Custom' : ''}
                  </div>
                </div>
                {multi && (
                  <div className={`h-7 w-7 rounded-full border-2 flex items-center justify-center ${isSel ? 'bg-accent border-accent text-accent-ink' : 'border-line'}`}>
                    {isSel && <IconCheck size={16} strokeWidth={3} />}
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
