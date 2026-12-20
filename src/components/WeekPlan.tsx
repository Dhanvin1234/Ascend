import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { DAY_SHORT, SPLIT_TEMPLATES, applyTemplate, deleteCustomSplit, saveCustomSplit, isOneOff, parseDay, plannedFor, todayIndex } from '../lib/weekPlan';
import { weekStart } from '../lib/calc/dates';
import { Sheet } from './Sheet';
import { Card } from './ui';
import { IconCalendar, IconCheck, IconChevronRight, IconPlus, IconTrash } from './Icons';
import { CustomSplitEditor } from './CustomSplit';

/** The weekly split: one row per day, today highlighted, done days ticked. */
export function WeekPlan() {
  const nav = useNavigate();
  const s = useSettings();
  const [params, setParams] = useSearchParams();
  const [templates, setTemplatesRaw] = useState(params.get('split') === '1');
  const [building, setBuilding] = useState<null | 'new' | { id: string; name: string; days: (string | null)[] }>(null);
  const setTemplates = (v: boolean) => { setTemplatesRaw(v); if (!v && params.has('split')) setParams({}, { replace: true }); };
  const names = useLiveQuery(async () => new Map((await db.routines.toArray()).map((r) => [r.id, r.name])), []);
  const doneDays = useLiveQuery(async () => {
    const start = weekStart(Date.now()).getTime();
    const ws = await db.workouts.where('startedAt').aboveOrEqual(start).filter((w) => w.status === 'finished').toArray();
    return new Set(ws.map((w) => todayIndex(new Date(w.startedAt))));
  }, []) ?? new Set<number>();
  const days = Array.from({ length: 7 }, (_, i) => parseDay(String(i)));
  const plan = days.map((d) => plannedFor(s, d.key));
  const today = todayIndex();
  const empty = plan.every((p) => !p);
  return (
    <div data-tour="week">
      <div className="flex items-end justify-between mt-7 mb-3">
        <h2 className="text-[13px] uppercase tracking-[.08em] font-bold text-muted">Your week</h2>
        <div className="flex items-center gap-4">
          <button data-tour="calendar" className="text-accent text-[14px] font-semibold flex items-center gap-1" onClick={() => nav('/plan')}><IconCalendar size={16} />Calendar</button>
          <button className="text-accent text-[14px] font-semibold" onClick={() => setTemplates(true)}>{empty ? 'Pick a split' : 'Change split'}</button>
        </div>
      </div>
      {empty ? (
        <Card onClick={() => setTemplates(true)} className="text-center py-6">
          <div className="font-bold text-[17px]">Plan your week</div>
          <div className="text-muted text-[14px] mt-1">Pick a split like Push / Pull / Legs + Upper / Lower, or assign workouts to days yourself.</div>
        </Card>
      ) : (
        <Card className="p-0 divide-y divide-line overflow-hidden">
          {plan.map((rid, i) => {
            const isToday = i === today;
            const done = doneDays.has(i);
            return (
              <button key={i} onClick={() => nav(`/day/${days[i].key}`)} aria-label={`${DAY_SHORT[i]}: ${rid ? names?.get(rid) ?? 'Workout' : 'Rest'}`}
                className={`press w-full flex items-center gap-3 px-4 min-h-[52px] text-left ${isToday ? 'bg-accent/10' : ''}`}>
                <span className={`w-10 text-[13px] font-bold uppercase ${isToday ? 'text-accent' : 'text-muted'}`}>{DAY_SHORT[i]}</span>
                <span className={`flex-1 truncate ${rid ? 'font-semibold' : 'text-muted'}`}>{rid ? names?.get(rid) ?? 'Workout' : 'Rest'}{isOneOff(s, days[i].key) && <span className="ml-2 text-[11px] font-bold uppercase tracking-wider text-info">This week</span>}</span>
                {isToday && <span className="text-[11px] font-bold uppercase tracking-wider text-accent">Today</span>}
                {done && <span className="h-6 w-6 rounded-full bg-accent text-accent-ink flex items-center justify-center"><IconCheck size={14} strokeWidth={3} /></span>}
                <IconChevronRight className="text-muted" size={18} />
              </button>
            );
          })}
        </Card>
      )}
      <Sheet open={templates} onClose={() => { setTemplates(false); setBuilding(null); }} title={building ? 'Custom split' : 'Pick a split'} tall={!!building}>
        {building ? (
          <CustomSplitEditor initial={building === 'new' ? { name: 'My split', days: plan } : building} onSaved={() => { setTemplates(false); setBuilding(null); }} />
        ) : (
          <>
            <button onClick={() => setBuilding('new')} className="press w-full rounded-2xl border-2 border-dashed border-accent/60 px-4 py-4 text-left mb-4">
              <div className="font-extrabold text-accent flex items-center gap-2"><IconPlus size={18} />Build a custom split</div>
              <div className="text-muted text-[13px] mt-0.5">Choose what you train each day, and make new workouts as you go.</div>
            </button>
            {(s.customSplits ?? []).length > 0 && (
              <>
                <div className="text-[12px] font-bold uppercase tracking-[.08em] text-muted mb-2">Your splits</div>
                <div className="space-y-2 mb-4">
                  {(s.customSplits ?? []).map((c) => (
                    <div key={c.id} className="rounded-2xl bg-surface-2 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button className="flex-1 text-left" onClick={async () => { await saveCustomSplit(c); setTemplates(false); }}>
                          <div className="font-bold">{c.name}</div>
                          <div className="text-muted text-[13px] truncate">{c.days.map((d, i) => (d ? `${DAY_SHORT[i]} ${names?.get(d) ?? ''}` : null)).filter(Boolean).join(' · ')}</div>
                        </button>
                        <button className="text-accent text-[14px] font-semibold px-2 h-9" onClick={() => setBuilding(c)}>Edit</button>
                        <button aria-label={`Delete ${c.name}`} className="text-muted h-9 w-9 flex items-center justify-center" onClick={() => deleteCustomSplit(c.id)}><IconTrash size={18} /></button>
                      </div>
                      <div className="flex gap-1 mt-2">{c.days.map((d, i) => <span key={i} className={`flex-1 h-1.5 rounded-full ${d ? 'bg-accent' : 'bg-line'}`} />)}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className="text-[12px] font-bold uppercase tracking-[.08em] text-muted mb-2">Ready-made splits</div>
            <div className="space-y-2">
              {SPLIT_TEMPLATES.map((t) => (
                <button key={t.name} onClick={async () => { await applyTemplate(t); setTemplates(false); }}
                  className="press w-full text-left rounded-2xl bg-surface-2 px-4 py-3">
                  <div className="font-bold">{t.name}</div>
                  <div className="text-muted text-[13px]">{t.description}</div>
                  <div className="flex gap-1 mt-2">
                    {t.days.map((d, i) => <span key={i} className={`flex-1 h-1.5 rounded-full ${d ? 'bg-accent' : 'bg-line'}`} />)}
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}
