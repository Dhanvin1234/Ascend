import { useState } from 'react';
import type { Settings } from '../db/types';
import { useSettings } from '../hooks/useSettings';
import { calculatePlates } from '../lib/calc/plates';
import { estimate1RM, repTable } from '../lib/calc/oneRm';
import { warmupSets } from '../lib/calc/warmup';
import { toDisplay } from '../lib/calc/units';
import { NumInput } from '../components/NumInput';
import { Card, Page, Segmented, SectionTitle } from '../components/ui';

export function barFor(s: Settings): number {
  if (s.unit === 'kg') return s.barWeightKg;
  return s.barWeightKg === 20 ? 45 : s.barWeightKg === 15 ? 35 : Math.round(toDisplay(s.barWeightKg, 'lb'));
}

const PLATE_COLORS: Record<string, string> = {
  '25': '#E5484D', '20': '#3E63DD', '15': '#F5D90A', '10': '#30A46C', '5': '#F2F4F7', '2.5': '#8B93A1', '1.25': '#5F6774',
  '45': '#3E63DD', '35': '#F5D90A', '10lb': '#30A46C', '5lb': '#F2F4F7', '2.5lb': '#8B93A1',
};

function plateColor(p: number, unit: string) {
  if (unit === 'lb' && [10, 5, 2.5].includes(p)) return PLATE_COLORS[`${p}lb`];
  if (unit === 'lb' && p === 25) return '#30A46C';
  return PLATE_COLORS[String(p)] ?? '#8B93A1';
}

type Tool = 'plates' | '1rm' | 'warmup';

export default function Tools() {
  const [tool, setTool] = useState<Tool>('plates');
  return (
    <Page back="Profile" title="Tools">
      <Segmented value={tool} onChange={setTool} options={[{ value: 'plates', label: 'Plates' }, { value: '1rm', label: '1RM' }, { value: 'warmup', label: 'Warm-up' }]} />
      {tool === 'plates' && <PlateCalc />}
      {tool === '1rm' && <OneRmCalc />}
      {tool === 'warmup' && <WarmupCalc />}
    </Page>
  );
}

function PlateCalc() {
  const s = useSettings();
  const [target, setTarget] = useState<number | undefined>(s.unit === 'kg' ? 100 : 225);
  const bar = barFor(s);
  const plates = s.unit === 'kg' ? s.platesKg : s.platesLb;
  const r = target ? calculatePlates(target, bar, plates) : null;
  const maxP = Math.max(...plates);
  return (
    <>
      <SectionTitle>Target weight ({s.unit})</SectionTitle>
      <Card>
        <NumInput ariaLabel="Target weight" decimal value={target} onCommit={setTarget} className="h-14 text-[24px]" />
        <div className="text-muted text-[13px] mt-2">Bar {bar} {s.unit} · plates {plates.join(', ')} (change in Settings)</div>
      </Card>
      {r && (
        <Card className="mt-4">
          <div className="text-muted text-[13px] uppercase tracking-wider font-bold">Each side</div>
          <div className="flex items-center h-36 mt-2" role="img" aria-label={`Plates per side: ${r.perSide.join(', ') || 'none'}`}>
            <div className="h-3 w-10 bg-[#8B93A1] rounded-l" />
            <div className="h-8 w-2.5 bg-[#8B93A1] rounded-sm" />
            {r.perSide.map((p, i) => (
              <div key={i} className="mx-[1px] rounded-[4px] flex items-center justify-center text-[10px] font-bold text-black/70"
                style={{ height: `${40 + 92 * (p / maxP)}px`, width: p >= 10 ? 20 : 14, background: plateColor(p, s.unit) }} />
            ))}
            <div className="h-3 flex-1 bg-[#8B93A1] rounded-r" />
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {r.perSide.length === 0 ? <span className="text-muted">Just the bar.</span> :
              Object.entries(r.perSide.reduce<Record<string, number>>((a, p) => { a[p] = (a[p] ?? 0) + 1; return a; }, {}))
                .sort((a, b) => Number(b[0]) - Number(a[0]))
                .map(([p, n]) => <span key={p} className="h-9 px-3 rounded-full bg-surface-2 inline-flex items-center font-bold tnum">{n} × {p}</span>)}
          </div>
          {!r.exact && <div className="text-warn text-[14px] mt-3">Can't load exactly. Closest is {r.achieved} {s.unit} ({r.remainder} {s.unit} short).</div>}
        </Card>
      )}
    </>
  );
}

function OneRmCalc() {
  const { unit } = useSettings();
  const [w, setW] = useState<number | undefined>(unit === 'kg' ? 80 : 185);
  const [reps, setReps] = useState<number | undefined>(5);
  const [rpe, setRpe] = useState<number | undefined>();
  const one = w && reps ? estimate1RM(w, reps, rpe) : undefined;
  return (
    <>
      <SectionTitle>Your set</SectionTitle>
      <Card className="grid grid-cols-3 gap-3">
        <label className="text-[12px] text-muted font-bold uppercase">{unit}<NumInput ariaLabel="Weight" decimal value={w} onCommit={setW} className="mt-1" /></label>
        <label className="text-[12px] text-muted font-bold uppercase">Reps<NumInput ariaLabel="Reps" value={reps} onCommit={setReps} className="mt-1" /></label>
        <label className="text-[12px] text-muted font-bold uppercase">RPE (opt.)<NumInput ariaLabel="RPE" decimal value={rpe} onCommit={setRpe} className="mt-1" /></label>
      </Card>
      <Card className="mt-4 text-center">
        <div className="text-muted text-[13px] uppercase tracking-wider font-bold">Estimated 1RM</div>
        <div className="text-[48px] font-extrabold tnum text-accent leading-tight">{one ? `${Math.round(one * 10) / 10}` : '–'}<span className="text-[22px] text-muted"> {unit}</span></div>
        {reps && reps > 12 && <div className="text-warn text-[13px]">Estimates aren't reliable above 12 reps.</div>}
      </Card>
      {one && (
        <Card className="mt-4 p-0 divide-y divide-line">
          {repTable(one).map((r) => (
            <div key={r.reps} className="flex items-center px-4 h-11 tnum">
              <span className="w-16 font-semibold">{r.reps} rep{r.reps > 1 ? 's' : ''}</span>
              <span className="flex-1 text-muted">{r.pct}%</span>
              <span className="font-bold">{Math.round(r.weight * 10) / 10} {unit}</span>
            </div>
          ))}
        </Card>
      )}
      <div className="text-muted text-[12px] mt-3">Epley formula. RPE adds reps in reserve: 5 reps at RPE 8 counts as 7.</div>
    </>
  );
}

function WarmupCalc() {
  const s = useSettings();
  const [work, setWork] = useState<number | undefined>(s.unit === 'kg' ? 100 : 225);
  const bar = barFor(s);
  const plates = s.unit === 'kg' ? s.platesKg : s.platesLb;
  const sets = work ? warmupSets(work, bar, plates) : [];
  return (
    <>
      <SectionTitle>Working weight ({s.unit})</SectionTitle>
      <Card><NumInput ariaLabel="Working weight" decimal value={work} onCommit={setWork} className="h-14 text-[24px]" /></Card>
      <Card className="mt-4 p-0 divide-y divide-line">
        {sets.length === 0 ? <div className="p-4 text-muted">Enter a weight above the bar.</div> : sets.map((x, i) => {
          const perSide = calculatePlates(x.weight, bar, plates).perSide;
          return (
            <div key={i} className="flex items-center px-4 min-h-14 tnum gap-3">
              <span className="h-8 w-8 rounded-full bg-warn/15 text-warn font-bold flex items-center justify-center text-[14px]">W</span>
              <div className="flex-1">
                <div className="font-bold">{x.weight} {s.unit} × {x.reps}</div>
                <div className="text-muted text-[12px]">{x.pct ? `${x.pct}%` : 'Empty bar'}{perSide.length ? ` · per side ${perSide.join(' + ')}` : ''}</div>
              </div>
            </div>
          );
        })}
        {work && <div className="flex items-center px-4 min-h-14 gap-3"><span className="h-8 w-8 rounded-full bg-accent text-accent-ink font-bold flex items-center justify-center text-[14px]">1</span><span className="font-bold tnum">{work} {s.unit} working sets</span></div>}
      </Card>
    </>
  );
}
