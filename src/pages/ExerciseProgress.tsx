import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { exerciseSessions } from '../lib/progress';
import { formatWeight, toDisplay } from '../lib/calc/units';
import { LineTime } from '../components/Charts';
import { ExerciseDetail } from '../components/ExerciseDetail';
import { Card, Chip, Page, Segmented, SectionTitle } from '../components/ui';

type Metric = 'e1rm' | 'best' | 'volume';
const RANGES = [{ k: '1M', d: 31 }, { k: '3M', d: 92 }, { k: '1Y', d: 366 }, { k: 'All', d: 0 }];

export default function ExerciseProgress() {
  const { id } = useParams();
  const { unit } = useSettings();
  const ex = useLiveQuery(() => db.exercises.get(id!), [id]);
  const sessions = useLiveQuery(() => exerciseSessions(id!), [id]) ?? [];
  const [metric, setMetric] = useState<Metric>('e1rm');
  const [range, setRange] = useState('3M');
  if (!ex) return <Page back><div /></Page>;
  const days = RANGES.find((r) => r.k === range)!.d;
  const since = days ? Date.now() - days * 86400000 : 0;
  const weighted = sessions.some((s) => s.bestWeight > 0);
  const inRange = sessions.filter((s) => s.date >= since);
  const data = inRange.map((s) => ({
    x: s.date,
    y: metric === 'e1rm' ? toDisplay(s.e1rm, unit) : metric === 'best' ? (weighted ? toDisplay(s.bestWeight, unit) : s.bestSet?.reps ?? 0) : toDisplay(s.volume, unit),
  })).filter((p) => p.y > 0);
  const best = {
    e1rm: Math.max(0, ...sessions.map((s) => s.e1rm)),
    weight: Math.max(0, ...sessions.map((s) => s.bestWeight)),
    volume: Math.max(0, ...sessions.map((s) => s.volume)),
    reps: Math.max(0, ...sessions.flatMap((s) => s.sets.filter((x) => x.type !== 'warmup').map((x) => x.reps ?? 0))),
  };
  return (
    <Page back="Progress" title={ex.name}>
      {weighted ? (
        <Segmented value={metric} onChange={setMetric} options={[{ value: 'e1rm', label: 'Est. 1RM' }, { value: 'best', label: 'Best set' }, { value: 'volume', label: 'Volume' }]} />
      ) : null}
      <Card className="mt-3">
        <div className="text-muted text-[13px]">{metric === 'e1rm' ? 'Estimated one-rep max' : metric === 'best' ? (weighted ? 'Heaviest weight lifted' : 'Most reps in a set') : 'Total work-set volume (weight × reps)'}</div>
        <div className="text-[28px] font-extrabold tnum">{data.length ? `${data[data.length - 1].y} ${weighted || metric !== 'best' ? unit : 'reps'}` : '–'}</div>
        <LineTime data={data} unit={weighted || metric !== 'best' ? unit : 'reps'} />
        <div className="flex gap-2 mt-3">
          {RANGES.map((r) => <Chip key={r.k} active={range === r.k} onClick={() => setRange(r.k)}>{r.k}</Chip>)}
        </div>
      </Card>
      <SectionTitle>Personal bests</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {(weighted ? [['Est. 1RM', formatWeight(best.e1rm, unit)], ['Heaviest', formatWeight(best.weight, unit)], ['Best session volume', formatWeight(best.volume, unit)], ['Most reps', String(best.reps)]] : [['Most reps', String(best.reps)], ['Sessions', String(sessions.length)]]).map(([l, v]) => (
          <Card key={l}><div className="text-[20px] font-extrabold tnum">{v}</div><div className="text-muted text-[12px] uppercase tracking-wider font-semibold mt-0.5">{l}</div></Card>
        ))}
      </div>
      <SectionTitle>History</SectionTitle>
      <Card className="p-0 divide-y divide-line">
        {[...sessions].reverse().slice(0, 30).map((s) => (
          <div key={s.workoutId} className="px-4 py-3">
            <div className="text-muted text-[13px]">{new Date(s.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</div>
            <div className="text-[14px] tnum mt-0.5">{s.sets.filter((x) => x.type !== 'warmup').map((x) => x.weightKg ? `${formatWeight(x.weightKg, unit, false)}×${x.reps}` : `${x.reps ?? ''}`).join(', ')}</div>
          </div>
        ))}
      </Card>
      <SectionTitle>How to do it</SectionTitle>
      <Card><ExerciseDetail ex={ex} /></Card>
    </Page>
  );
}
