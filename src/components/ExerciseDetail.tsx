import type { Exercise } from '../db/types';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/exercises';
import { MuscleBadge } from './ExerciseList';

export function ExerciseDetail({ ex }: { ex: Exercise }) {
  return (
    <div>
      <div className="flex items-center gap-3 mt-2">
        <MuscleBadge muscle={ex.primaryMuscle} size={56} />
        <div>
          <div className="text-[15px] text-muted">{EQUIPMENT_LABELS[ex.equipment]}{ex.isCustom ? ' · Custom' : ''}</div>
          <div className="text-[15px]"><span className="font-semibold">{MUSCLE_LABELS[ex.primaryMuscle]}</span>
            {ex.secondaryMuscles.length > 0 && <span className="text-muted">, {ex.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}</span>}
          </div>
        </div>
      </div>
      {ex.instructions.length > 0 && (
        <>
          <div className="text-[13px] font-bold uppercase tracking-[.08em] text-muted mt-6 mb-2">Form cues</div>
          <ol className="space-y-2">
            {ex.instructions.map((c, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className="h-6 w-6 shrink-0 rounded-full bg-accent/15 text-accent text-[13px] font-bold flex items-center justify-center">{i + 1}</span>
                <span className="text-[15px] leading-snug pt-0.5">{c}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
