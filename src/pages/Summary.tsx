import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { formatDurationWords } from '../lib/calc/dates';
import { formatWeight } from '../lib/calc/units';
import { completedSetCount, workoutVolumeKg } from '../lib/calc/volume';
import { PR_LABELS } from '../lib/calc/prs';
import { Button, Card, SectionTitle } from '../components/ui';
import { Buddy } from '../components/Buddy';
import { IconTrophy } from '../components/Icons';
import { ShareButton } from '../components/ShareCard';
import { routineFromWorkout } from '../lib/routines';

export default function Summary() {
  const { id } = useParams();
  const nav = useNavigate();
  const { unit } = useSettings();
  const w = useLiveQuery(() => db.workouts.get(id!), [id]);
  const prs = useLiveQuery(() => db.personalRecords.where('workoutId').equals(id!).toArray(), [id]) ?? [];
  const exMap = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);
  if (!w) return null;
  const duration = (w.endedAt ?? Date.now()) - w.startedAt;
  return (
    <div className="anim-page px-5 pt-safe pb-36">
      <div className="flex flex-col items-center text-center mt-8">
        <div className="anim-pop"><Buddy mood={prs.length ? 'hype' : 'flex'} size={130} bob /></div>
        <div className="text-accent font-extrabold uppercase tracking-[.14em] text-[13px] mt-2">{prs.length ? `Workout complete · ${prs.length} new ${prs.length === 1 ? 'record' : 'records'}!` : 'Workout complete. Beast mode.'}</div>
        <h1 className="text-[30px] font-extrabold tracking-tight leading-tight mt-1">{w.name}</h1>
        <div className="text-muted mt-1">{new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      </div>
      <div className="grid grid-cols-3 gap-3 mt-7">
        <Stat label="Duration" value={formatDurationWords(duration)} />
        <Stat label="Volume" value={formatWeight(workoutVolumeKg(w), unit)} />
        <Stat label="Sets" value={String(completedSetCount(w))} />
      </div>
      {prs.length > 0 && (
        <>
          <SectionTitle>Personal records</SectionTitle>
          <Card className="space-y-2">
            {prs.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-full bg-accent/15 text-accent flex items-center justify-center"><IconTrophy size={17} /></span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{exMap?.get(p.exerciseId)?.name}</div>
                  <div className="text-muted text-[13px]">{PR_LABELS[p.type]}</div>
                </div>
                <div className="font-bold tnum">{p.type === 'reps' ? `${p.value} reps` : formatWeight(p.value, unit)}</div>
              </div>
            ))}
          </Card>
        </>
      )}
      <SectionTitle>Exercises</SectionTitle>
      <Card className="divide-y divide-line p-0">
        {w.exercises.map((we) => {
          const best = [...we.sets].filter((s) => s.type !== 'warmup').sort((a, b) => (b.weightKg ?? 0) * (b.reps ?? 0) - (a.weightKg ?? 0) * (a.reps ?? 0))[0];
          return (
            <div key={we.id} className="flex items-center justify-between px-4 py-3">
              <div className="min-w-0">
                <div className="font-semibold truncate">{exMap?.get(we.exerciseId)?.name}</div>
                <div className="text-muted text-[13px]">{we.sets.length} {we.sets.length === 1 ? 'set' : 'sets'}</div>
              </div>
              <div className="text-[14px] tnum text-right">{best?.weightKg ? `${formatWeight(best.weightKg, unit)} × ${best.reps}` : best?.reps ? `${best.reps} reps` : ''}</div>
            </div>
          );
        })}
      </Card>
      <div className="mt-6 space-y-3">
        <ShareButton workoutId={w.id} />
        {!w.routineId && <Button block variant="secondary" onClick={async () => { const r = await routineFromWorkout(w); nav(`/routine/${r.id}`); }}>Save as routine</Button>}
        <Button block variant="secondary" onClick={() => nav('/', { replace: true })}>Done</Button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="text-center px-2">
      <div className="text-[18px] font-extrabold tnum leading-tight">{value}</div>
      <div className="text-muted text-[12px] mt-1 uppercase tracking-wider font-semibold">{label}</div>
    </Card>
  );
}
