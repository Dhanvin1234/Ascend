import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { dayKey } from '../lib/calc/dates';
import { isOneOff, plannedFor } from '../lib/weekPlan';
import { Card, Page } from '../components/ui';
import { IconCheck, IconChevronLeft, IconChevronRight } from '../components/Icons';

/** Short tag that fits under a date: "Push", "C&B", "UA". */
export function shortName(name: string): string {
  const clean = name.replace(/\(.*?\)/g, '').trim();
  if (clean.length <= 5) return clean;
  const words = clean.split(/\s+/);
  if (words.length === 1) return clean.slice(0, 4);
  return words.map((w) => (w === '&' ? '&' : w[0].toUpperCase())).join('').slice(0, 4);
}

export default function PlanCalendar() {
  const nav = useNavigate();
  const s = useSettings();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const names = useLiveQuery(async () => new Map((await db.routines.toArray()).map((r) => [r.id, r.name])), []);
  const done = useLiveQuery(async () => {
    const ws = await db.workouts.where('status').equals('finished').toArray();
    return new Set(ws.map((w) => dayKey(w.startedAt)));
  }, []) ?? new Set<string>();

  const offset = (month.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = dayKey(new Date());
  const cells = [...Array<null>(offset).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  const used = new Map<string, string>();
  let planned = 0;
  for (const d of cells) {
    if (!d) continue;
    const rid = plannedFor(s, dayKey(d));
    if (rid) { planned++; const n = names?.get(rid); if (n) used.set(shortName(n), n); }
  }

  return (
    <Page back="Back" title="Calendar" subtitle="Tap any date to plan or log it">
      <Card className="p-3">
        <div className="flex items-center justify-between">
          <button aria-label="Previous month" className="h-10 w-10 flex items-center justify-center text-accent" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><IconChevronLeft /></button>
          <div className="text-center">
            <div className="font-bold text-[17px]">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</div>
            <div className="text-muted text-[12px]">{planned} planned {planned === 1 ? 'workout' : 'workouts'}</div>
          </div>
          <button aria-label="Next month" className="h-10 w-10 flex items-center justify-center text-accent" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><IconChevronRight /></button>
        </div>
        <div className="grid grid-cols-7 mt-2 text-center text-[11px] font-bold text-muted uppercase">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 mt-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const k = dayKey(d);
            const rid = plannedFor(s, k);
            const name = rid ? names?.get(rid) : undefined;
            const isDone = done.has(k);
            const past = k < today;
            return (
              <button key={i} onClick={() => nav(`/day/${k}`)} aria-label={`${k}: ${name ?? 'Rest'}${isDone ? ', done' : ''}`}
                className={`press relative h-[58px] rounded-xl flex flex-col items-center justify-start pt-1.5 gap-0.5
                  ${k === today ? 'ring-2 ring-accent' : ''} ${isDone ? 'bg-accent text-accent-ink' : rid ? 'bg-surface-2' : ''} ${past && !isDone ? 'opacity-50' : ''}`}>
                <span className="text-[14px] font-bold tnum">{d.getDate()}</span>
                {isDone ? <IconCheck size={14} strokeWidth={3} /> : name && <span className="text-[10px] font-bold leading-none text-accent truncate max-w-full px-0.5">{shortName(name)}</span>}
                {isOneOff(s, k) && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-info" />}
              </button>
            );
          })}
        </div>
      </Card>
      {used.size > 0 && (
        <Card className="mt-3 space-y-1.5">
          {[...used].map(([tag, n]) => (
            <div key={tag} className="flex items-center gap-3 text-[14px]">
              <span className="w-10 text-accent font-bold text-[12px]">{tag}</span><span>{n}</span>
            </div>
          ))}
        </Card>
      )}
      <div className="text-muted text-[13px] mt-3 px-1">
        Your weekly split repeats every week. Tap a date, then <b>Change</b>, to pick a workout for <b>every</b> week on that day or for <b>only that date</b>. A blue dot marks a one-off date.
      </div>
    </Page>
  );
}
