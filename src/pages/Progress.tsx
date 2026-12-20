import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import type { Muscle } from '../db/types';
import { useSettings } from '../hooks/useSettings';
import { loggedExercises } from '../lib/progress';
import { setsPerMuscle } from '../lib/calc/volume';
import { weekStart, dayKey } from '../lib/calc/dates';
import { formatWeight, fromDisplay, toDisplay } from '../lib/calc/units';
import { uid } from '../lib/id';
import { MUSCLE_LABELS } from '../data/exercises';
import { MuscleBadge } from '../components/ExerciseList';
import { Bars, LineTime } from '../components/Charts';
import { NumInput } from '../components/NumInput';
import { Button, Card, Chip, Empty, Page, Segmented, SectionTitle } from '../components/ui';
import { IconChart, IconChevronRight, IconClose } from '../components/Icons';

type Tab = 'exercises' | 'muscles' | 'body';

export default function Progress() {
  const [tab, setTab] = useState<Tab>(() => (sessionStorage.getItem('progressTab') as Tab) || 'exercises');
  const set = (t: Tab) => { setTab(t); sessionStorage.setItem('progressTab', t); };
  return (
    <Page title="Progress">
      <Segmented value={tab} onChange={set} options={[{ value: 'exercises', label: 'Exercises' }, { value: 'muscles', label: 'Muscles' }, { value: 'body', label: 'Body weight' }]} />
      {tab === 'exercises' && <ExercisesTab />}
      {tab === 'muscles' && <MusclesTab />}
      {tab === 'body' && <BodyTab />}
    </Page>
  );
}

function ExercisesTab() {
  const nav = useNavigate();
  const list = useLiveQuery(loggedExercises, []);
  const exMap = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);
  const prs = useLiveQuery(() => db.personalRecords.orderBy('achievedAt').reverse().limit(5).toArray(), []) ?? [];
  const { unit } = useSettings();
  if (!list) return null;
  if (!list.length) return <Empty icon={<IconChart size={40} />} title="No progress yet" text="Log a workout and your charts appear here." />;
  return (
    <>
      {prs.length > 0 && (
        <>
          <SectionTitle>Recent records</SectionTitle>
          <Card className="space-y-2">
            {prs.map((p) => (
              <div key={p.id} className="flex justify-between gap-3 text-[15px]">
                <span className="truncate">{exMap?.get(p.exerciseId)?.name}</span>
                <span className="font-bold tnum shrink-0">{p.type === 'reps' ? `${p.value} reps` : formatWeight(p.value, unit)}</span>
              </div>
            ))}
          </Card>
        </>
      )}
      <SectionTitle>Your exercises</SectionTitle>
      <div className="space-y-2">
        {list.map((l) => {
          const ex = exMap?.get(l.exerciseId);
          if (!ex) return null;
          return (
            <Card key={l.exerciseId} onClick={() => nav(`/progress/${l.exerciseId}`)} className="flex items-center gap-3 py-3">
              <MuscleBadge muscle={ex.primaryMuscle} size={40} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{ex.name}</div>
                <div className="text-muted text-[13px]">{l.sessions} {l.sessions === 1 ? 'session' : 'sessions'} · last {new Date(l.last).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div>
              </div>
              <IconChevronRight className="text-muted" size={20} />
            </Card>
          );
        })}
      </div>
    </>
  );
}

function MusclesTab() {
  const data = useLiveQuery(async () => {
    const ws = await db.workouts.where('status').equals('finished').toArray();
    const ex = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    return { ws, ex };
  }, []);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  if (!data) return null;
  const start = weekStart(Date.now()).getTime();
  const thisWeek = setsPerMuscle(data.ws.filter((w) => w.startedAt >= start), data.ex);
  const rows = (Object.entries(thisWeek) as [Muscle, number][]).sort((a, b) => b[1] - a[1]);
  const max = Math.max(10, ...rows.map((r) => r[1]));
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const s = new Date(start); s.setDate(s.getDate() - 7 * (11 - i));
    const e = new Date(s); e.setDate(e.getDate() + 7);
    const inWeek = data.ws.filter((w) => w.startedAt >= s.getTime() && w.startedAt < e.getTime());
    const y = muscle ? setsPerMuscle(inWeek, data.ex)[muscle] ?? 0
      : inWeek.reduce((a, w) => a + w.exercises.reduce((b, we) => b + we.sets.filter((x) => x.completed && x.type !== 'warmup').length, 0), 0);
    return { x: s.getTime(), y: Math.round(y * 10) / 10, label: s.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) };
  });
  const allMuscles = [...new Set(data.ws.flatMap((w) => w.exercises.map((e) => data.ex.get(e.exerciseId)?.primaryMuscle).filter(Boolean)))] as Muscle[];
  return (
    <>
      <SectionTitle>Sets this week</SectionTitle>
      <Card>
        {rows.length === 0 ? <div className="text-muted text-[14px] py-4 text-center">No sets logged since Monday.</div> : (
          <div className="space-y-2.5">
            {rows.map(([m, v]) => (
              <div key={m} className="flex items-center gap-3">
                <div className="w-24 text-[14px] truncate">{MUSCLE_LABELS[m]}</div>
                <div className="flex-1 h-2.5 rounded-full bg-surface-2 overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${(v / max) * 100}%` }} /></div>
                <div className="w-9 text-right tnum font-semibold text-[14px]">{Math.round(v * 10) / 10}</div>
              </div>
            ))}
          </div>
        )}
        <div className="text-muted text-[12px] mt-3">Hard sets: 1 per set for the main muscle, ½ for each helper muscle. Warm-ups don't count.</div>
      </Card>
      <SectionTitle>Weekly sets · last 12 weeks</SectionTitle>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 mb-3">
        <Chip active={!muscle} onClick={() => setMuscle(null)}>All muscles</Chip>
        {allMuscles.map((m) => <Chip key={m} active={muscle === m} onClick={() => setMuscle(m)}>{MUSCLE_LABELS[m]}</Chip>)}
      </div>
      <Card><Bars data={weeks} unit="sets" /></Card>
    </>
  );
}

function BodyTab() {
  const { unit } = useSettings();
  const entries = useLiveQuery(() => db.bodyWeights.orderBy('date').toArray(), []) ?? [];
  const [val, setVal] = useState<number | undefined>();
  const [date, setDate] = useState(dayKey(Date.now()));
  const latest = entries[entries.length - 1];
  const first = entries[0];
  async function add() {
    if (!val) return;
    const existing = await db.bodyWeights.where('date').equals(date).first();
    await db.bodyWeights.put({ id: existing?.id ?? uid(), date, weightKg: fromDisplay(val, unit) });
    setVal(undefined);
  }
  return (
    <>
      <SectionTitle>Log body weight</SectionTitle>
      <Card className="flex items-center gap-2">
        <input type="date" value={date} max={dayKey(Date.now())} onChange={(e) => setDate(e.target.value)} aria-label="Date"
          className="h-10 rounded-[10px] bg-surface-2 px-2 text-[15px] outline-none flex-1 min-w-0" />
        <div className="w-24"><NumInput ariaLabel="Body weight" decimal value={val} onCommit={setVal} placeholder={latest ? String(toDisplay(latest.weightKg, unit)) : unit} /></div>
        <Button className="min-h-10 h-10 px-4" onClick={add} disabled={!val}>Add</Button>
      </Card>
      {entries.length > 0 && (
        <>
          <SectionTitle>Trend</SectionTitle>
          <Card>
            <div className="flex items-baseline gap-3 mb-2">
              <div className="text-[28px] font-extrabold tnum">{formatWeight(latest.weightKg, unit)}</div>
              {entries.length > 1 && (
                <div className="text-muted text-[14px] tnum">{latest.weightKg - first.weightKg >= 0 ? '+' : '−'}{formatWeight(Math.abs(latest.weightKg - first.weightKg), unit)} since {new Date(first.date + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div>
              )}
            </div>
            <LineTime unit={unit} data={entries.map((e) => ({ x: new Date(e.date + 'T12:00').getTime(), y: toDisplay(e.weightKg, unit) }))} />
          </Card>
          <SectionTitle>Entries</SectionTitle>
          <Card className="p-0 divide-y divide-line">
            {[...entries].reverse().map((e) => (
              <div key={e.id} className="flex items-center px-4 min-h-12">
                <span className="flex-1">{new Date(e.date + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span className="font-semibold tnum">{formatWeight(e.weightKg, unit)}</span>
                <button aria-label="Delete entry" className="h-10 w-10 -mr-2 flex items-center justify-center text-muted" onClick={() => db.bodyWeights.delete(e.id)}><IconClose size={16} /></button>
              </div>
            ))}
          </Card>
        </>
      )}
    </>
  );
}
