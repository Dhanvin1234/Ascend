import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { dayKey, formatDurationWords } from '../lib/calc/dates';
import { formatWeight } from '../lib/calc/units';
import { workoutVolumeKg } from '../lib/calc/volume';
import { Calendar } from '../components/Calendar';
import { Card, Empty, Page, SectionTitle } from '../components/ui';
import { IconCalendar, IconTrophy } from '../components/Icons';

export default function History() {
  const nav = useNavigate();
  const { unit } = useSettings();
  const workouts = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().filter((w) => w.status === 'finished').toArray(), []) ?? [];
  const prCounts = useLiveQuery(async () => {
    const m = new Map<string, number>();
    for (const p of await db.personalRecords.toArray()) m.set(p.workoutId, (m.get(p.workoutId) ?? 0) + 1);
    return m;
  }, []);
  const exNames = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e.name])), []);
  const [month, setMonth] = useState(() => new Date());
  const [day, setDay] = useState<string | undefined>();
  const marked = useMemo(() => new Set(workouts.map((w) => dayKey(w.startedAt))), [workouts]);
  const monthKey = dayKey(month).slice(0, 7);
  const list = workouts.filter((w) => (day ? dayKey(w.startedAt) === day : dayKey(w.startedAt).startsWith(monthKey)));

  return (
    <Page title="History">
      <Calendar month={month} marked={marked} selected={day} onSelect={(d) => setDay(day === d ? undefined : d)} onMonth={(m) => { setMonth(m); setDay(undefined); }} />
      <SectionTitle right={day && <button className="text-accent text-[14px] font-semibold" onClick={() => setDay(undefined)}>Show month</button>}>
        {day ? new Date(day + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) : 'This month'}
      </SectionTitle>
      {workouts.length === 0 ? (
        <Empty icon={<IconCalendar size={40} />} title="No workouts yet" text="Finished workouts show up here." />
      ) : list.length === 0 ? (
        <div className="text-muted text-[15px] text-center py-8">No workouts {day ? 'on this day' : 'this month'}.</div>
      ) : (
        <div className="space-y-3">
          {list.map((w) => (
            <Card key={w.id} onClick={() => nav(`/history/${w.id}`)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-[17px] truncate">{w.name}</div>
                  <div className="text-muted text-[13px]">{new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · {formatDurationWords((w.endedAt ?? w.startedAt) - w.startedAt)} · {formatWeight(workoutVolumeKg(w), unit)}</div>
                </div>
                {!!prCounts?.get(w.id) && (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-accent/15 text-accent text-[12px] font-bold px-2 h-6"><IconTrophy size={13} />{prCounts.get(w.id)}</span>
                )}
              </div>
              <div className="mt-2 space-y-0.5 text-[14px]">
                {w.exercises.slice(0, 4).map((we) => (
                  <div key={we.id} className="flex justify-between gap-2"><span className="truncate">{we.sets.length} × {exNames?.get(we.exerciseId)}</span></div>
                ))}
                {w.exercises.length > 4 && <div className="text-muted">+{w.exercises.length - 4} more</div>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
