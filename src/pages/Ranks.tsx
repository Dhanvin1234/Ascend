import { BG } from '../lib/theme';
import { useState } from 'react';
import { db } from '../db/db';
import { useRanks } from '../hooks/useRanks';
import { useSettings, updateSettings } from '../hooks/useSettings';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Tier } from '../lib/calc/ranks';
import { CURL_STANDARDS, RANK_GROUPS, RANK_GROUP_LABELS, TIERS, TIER_COLORS, RANK_LIFT_LABELS, STANDARDS, division, strengthScore, type GroupRank, type RankGroup } from '../lib/calc/ranks';
import { formatWeight, fromDisplay, toDisplay } from '../lib/calc/units';
import { dayKey } from '../lib/calc/dates';
import { uid } from '../lib/id';
import { TierBadge } from '../components/TierBadge';
import { NumInput } from '../components/NumInput';
import { Button, Card, Page, SectionTitle, Segmented } from '../components/ui';

export function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-2.5 rounded-full bg-surface-2 overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(3, value * 100)}%`, background: color }} />
    </div>
  );
}

const LADDER_SIZE = 38;

/** A badge sitting inside a ring that fills as you progress. */
export function RingBadge({ tier, division: div, value, size, glow }: { tier: Tier; division?: 'I' | 'II' | 'III'; value: number; size: number; glow?: boolean }) {
  const c = TIER_COLORS[tier];
  const r = size / 2 - 5;
  const len = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-2)" strokeWidth="6" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={c} strokeWidth="6" fill="none" strokeLinecap="round"
          strokeDasharray={len} strokeDashoffset={len * (1 - Math.max(0.02, Math.min(1, value)))} style={{ transition: 'stroke-dashoffset .9s ease' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center"><TierBadge tier={tier} division={div} size={size * 0.72} glow={glow} /></div>
    </div>
  );
}

export function RankHero({ score, lifts }: { score: number; lifts: number }) {
  const d = division(score);
  const color = TIER_COLORS[d.tier];
  const pts = strengthScore(score);
  const top = d.tier === 'Apex';
  // progress inside the current division (each division is a third of a tier)
  const within = top ? 1 : (score - d.tierIndex) * 3 - (d.step - d.tierIndex * 3);
  const nextLabel = top ? '' : d.division === 'I' ? `${TIERS[d.tierIndex + 1]}${d.tierIndex + 1 < TIERS.length - 1 ? ' III' : ''}` : `${d.tier} ${d.division === 'III' ? 'II' : 'I'}`;
  return (
    <div className="relative overflow-hidden rounded-[28px] border px-5 pt-7 pb-5 text-center" style={{ borderColor: `${color}55`, background: `linear-gradient(180deg, ${color}26 0%, var(--surface) 45%, var(--surface) 100%)` }}>
      <div className="absolute left-1/2 top-[110px] -translate-x-1/2 -translate-y-1/2 h-[420px] w-[420px] rounded-full rank-rays opacity-40 pointer-events-none"
        style={{ background: `repeating-conic-gradient(from 0deg, ${color}33 0deg 6deg, transparent 6deg 18deg)`, maskImage: 'radial-gradient(circle, #000 20%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle, #000 20%, transparent 62%)' }} />
      <div className="absolute inset-x-0 top-0 h-48 pointer-events-none" style={{ background: `radial-gradient(60% 100% at 50% 0%, ${color}40, transparent)` }} />
      <div className="relative">
        <div className="anim-pop inline-block"><RingBadge tier={d.tier} division={d.division} value={within} size={190} glow /></div>
        <div className="text-muted text-[12px] font-bold uppercase tracking-[.16em] mt-2">Overall rank</div>
        <div className="text-[44px] font-black leading-none mt-1 tracking-tight" style={{ color, textShadow: `0 0 28px ${color}66` }}>{d.label}</div>
        {!top && (
          <div className="flex justify-center gap-1.5 mt-3">
            {(['III', 'II', 'I'] as const).map((dv) => (
              <span key={dv} className="h-7 min-w-10 px-2 rounded-full text-[12px] font-black flex items-center justify-center border"
                style={d.division === dv ? { background: color, color: '#100e1f', borderColor: color } : { borderColor: 'var(--line)', color: 'var(--muted)' }}>{d.tier} {dv}</span>
            ))}
          </div>
        )}
        <div className="mt-3 inline-flex items-baseline gap-1.5 rounded-full bg-bg/60 border border-line px-4 py-1.5">
          <span className="text-[22px] font-extrabold tnum">{pts}</span><span className="text-muted text-[13px] font-semibold">/ 1000 Strength Score</span>
        </div>
        <div className="mt-4 text-[14px] font-semibold">{top ? 'Top of the mountain. Legend status.' : <>{Math.round(within * 100)}% of the way to <span style={{ color }}>{nextLabel}</span></>}</div>
        <div className="text-muted text-[12px] mt-2">{lifts} of 6 muscle groups ranked</div>
      </div>
    </div>
  );
}

function Ladder({ score }: { score: number }) {
  const d = division(score);
  return (
    <div className="flex items-end justify-between px-1">
      {TIERS.map((t, i) => {
        const cur = i === d.tierIndex;
        return (
          <div key={t} className="flex flex-col items-center gap-1" style={{ opacity: i > d.tierIndex ? 0.45 : 1 }}>
            <div className={cur ? 'scale-125 -translate-y-1 transition-transform' : ''}><TierBadge tier={t} size={LADDER_SIZE} locked={i > d.tierIndex} division={cur ? d.division : undefined} /></div>
            <div className={`text-[10px] font-bold ${cur ? '' : 'text-muted'}`} style={cur ? { color: TIER_COLORS[t] } : undefined}>{t}</div>
          </div>
        );
      })}
    </div>
  );
}

function Radar({ groups }: { groups: GroupRank[] }) {
  const R = 90, cx = 130, cy = 132;
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 6; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
  const poly = (v: (i: number) => number) => RANK_GROUPS.map((_, i) => pt(i, v(i)).join(',')).join(' ');
  const by = new Map(groups.map((g) => [g.group, g]));
  const overall = groups.length ? division(groups.reduce((a, g) => a + g.score, 0) / groups.length) : undefined;
  const color = overall ? TIER_COLORS[overall.tier] : '#8B8F98';
  return (
    <svg viewBox="0 0 260 262" className="w-full max-w-[340px] mx-auto" role="img" aria-label="Muscle group strength chart">
      {[1, 2, 3, 4, 5, 6].map((lvl) => (
        <polygon key={lvl} points={poly(() => lvl / 6)} fill="none" stroke={TIER_COLORS[TIERS[lvl]]} strokeOpacity={0.28} strokeWidth={1} />
      ))}
      {RANK_GROUPS.map((_, i) => { const [x, y] = pt(i, 1); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#2a2f38" />; })}
      <polygon points={poly((i) => Math.max(0.04, (by.get(RANK_GROUPS[i])?.score ?? 0) / 6))} fill={color} fillOpacity={0.28} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {RANK_GROUPS.map((g, i) => {
        const r = by.get(g);
        const [x, y] = pt(i, Math.max(0.04, (r?.score ?? 0) / 6));
        const [lx, ly] = pt(i, 1.2);
        return (
          <g key={g}>
            {r && <circle cx={x} cy={y} r={4} fill={TIER_COLORS[r.tier]} stroke={BG} strokeWidth={2} />}
            <text x={lx} y={ly - 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#e8eaed">{RANK_GROUP_LABELS[g].replace('Posterior chain', 'Posterior')}</text>
            <text x={lx} y={ly + 9} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={r ? TIER_COLORS[r.tier] : '#6b717c'}>{r ? division(r.score).label : 'Unranked'}</text>
          </g>
        );
      })}
    </svg>
  );
}

const UNLOCK_HINT: Record<RankGroup, string> = {
  chest: 'Log a bench or chest press', back: 'Log a row or pulldown', shoulders: 'Log an overhead or shoulder press',
  arms: 'Log a curl or skull crusher', legs: 'Log a squat, leg press or hack squat', hinge: 'Log a deadlift, RDL or hip thrust',
};

export default function Ranks() {
  const ranks = useRanks();
  const { unit } = useSettings();
  const exNames = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e.name])), []);
  const [showTable, setShowTable] = useState(false);
  if (!ranks) return null;
  const needsSetup = !ranks.sex || !ranks.bodyWeightKg;
  return (
    <Page back="Profile" title="Strength ranks" subtitle="Your best lifts from the last 90 days, compared with your body weight.">
      {needsSetup ? <RankSetup /> : (
        <>
          {ranks.overall ? <RankHero score={ranks.overall.score} lifts={ranks.overall.lifts} /> : (
            <Card className="text-center py-8">
              <TierBadge tier="Foothill" size={90} locked />
              <div className="font-bold text-[18px] mt-3">Unranked</div>
              <div className="text-muted text-[14px] mt-1">Log a bench, row, press, curl, squat or deadlift to get your first rank.</div>
            </Card>
          )}

          <SectionTitle>The climb</SectionTitle>
          <Card className="pt-5 pb-3"><Ladder score={ranks.overall?.score ?? 0} /></Card>

          <SectionTitle>Muscle groups</SectionTitle>
          <Card className="pt-3 pb-1"><Radar groups={ranks.groups} /></Card>

          <div className="space-y-3 mt-3">
            {ranks.groups.map((g) => {
              const d = division(g.score);
              const color = TIER_COLORS[g.tier];
              const ex = exNames?.get(g.fromExerciseId) ?? 'your best lift';
              return (
                <div key={g.group} className="relative overflow-hidden rounded-[22px] border p-4" style={{ borderColor: `${color}40`, background: `linear-gradient(110deg, ${color}22 0%, var(--surface) 55%)` }}>
                  <div className="flex items-center gap-3">
                    <RingBadge tier={g.tier} division={d.division} value={g.progress} size={74} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="font-bold text-[17px]">{RANK_GROUP_LABELS[g.group]}</div>
                        <div className="text-[12px] font-bold tnum text-muted">{strengthScore(g.score)} pts</div>
                      </div>
                      <span className="inline-block mt-0.5 rounded-full px-2.5 py-0.5 text-[13px] font-black" style={{ background: `${color}2e`, color }}>{d.label}</span>
                      <div className="text-muted text-[12.5px] truncate">{ex} · {formatWeight(g.fromE1rmKg, unit)} est. 1RM</div>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl bg-bg/50 px-3 py-2 text-[13px] flex items-center gap-2">
                    <span>🎯</span>
                    <span>{g.nextTier ? <><b>{formatWeight(Math.max(0, g.nextTargetKg! - g.fromE1rmKg), unit)}</b> more on {ex} to reach <b style={{ color: TIER_COLORS[g.nextTier] }}>{g.nextTier}</b></> : 'Apex reached. Legendary.'}</span>
                  </div>
                </div>
              );
            })}
            {ranks.missingGroups.map((m) => (
              <Card key={m} className="flex items-center gap-3 opacity-70">
                <TierBadge tier="Foothill" size={52} locked />
                <div><div className="font-bold">{RANK_GROUP_LABELS[m]}</div><div className="text-muted text-[13px]">{UNLOCK_HINT[m]} to unlock</div></div>
              </Card>
            ))}
          </div>

          <SectionTitle right={<button className="text-accent text-[14px] font-semibold" onClick={() => setShowTable(!showTable)}>{showTable ? 'Hide' : 'Show'}</button>}>How ranks work</SectionTitle>
          {showTable && ranks.sex && (
            <Card className="overflow-x-auto p-3">
              <div className="text-[13px] mb-3 leading-snug">Each muscle group takes your best estimated 1RM from the last 90 days (dumbbells count per hand and are converted), divided by your body weight. Seven tiers, each split into III, II and I. Your overall rank is the average of your groups, and the Strength Score runs from 0 to 1000.</div>
              <table className="w-full text-[12px] tnum">
                <thead><tr className="text-muted"><th className="text-left font-semibold py-1">× BW</th>{TIERS.slice(1).map((t) => <th key={t} className="font-semibold px-1" style={{ color: TIER_COLORS[t] }}>{t}</th>)}</tr></thead>
                <tbody>
                  {Object.entries(STANDARDS[ranks.sex]).map(([lift, th]) => (
                    <tr key={lift} className="border-t border-line"><td className="py-1.5 pr-1">{RANK_LIFT_LABELS[lift as keyof typeof RANK_LIFT_LABELS]}</td>{th.map((v, i) => <td key={i} className="text-center">{v.toFixed(2)}</td>)}</tr>
                  ))}
                  <tr className="border-t border-line"><td className="py-1.5 pr-1">Barbell curl</td>{CURL_STANDARDS[ranks.sex].map((v, i) => <td key={i} className="text-center">{v.toFixed(2)}</td>)}</tr>
                </tbody>
              </table>
              <div className="text-muted text-[12px] mt-2">Ratios adapted from widely published beginner-to-elite strength standards. Foothill is anything below Trail.</div>
            </Card>
          )}
          <SectionTitle>Your details</SectionTitle>
          <RankSetup compact />
        </>
      )}
    </Page>
  );
}

function RankSetup({ compact }: { compact?: boolean }) {
  const s = useSettings();
  const ranks = useRanks();
  const [bw, setBw] = useState<number | undefined>(ranks?.bodyWeightKg ? toDisplay(ranks.bodyWeightKg, s.unit) : undefined);
  return (
    <Card>
      {!compact && <div className="text-[15px] mb-4">Ranks compare your lifts with standards for your sex and body weight. Set them once here; body weight also updates from your log in Progress.</div>}
      <div className="text-[13px] font-bold uppercase tracking-[.08em] text-muted mb-2">Sex (for standards)</div>
      <Segmented value={s.sex ?? ''} onChange={(v) => updateSettings({ sex: v as 'male' | 'female' })} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
      <div className="text-[13px] font-bold uppercase tracking-[.08em] text-muted mt-4 mb-2">Body weight ({s.unit})</div>
      <div className="flex gap-2">
        <NumInput ariaLabel="Body weight" decimal value={bw} onCommit={setBw} />
        <Button className="min-h-10 h-10 px-4" disabled={!bw} onClick={async () => {
          const date = dayKey(Date.now());
          const ex = await db.bodyWeights.where('date').equals(date).first();
          await db.bodyWeights.put({ id: ex?.id ?? uid(), date, weightKg: fromDisplay(bw!, s.unit) });
        }}>Save</Button>
      </div>
    </Card>
  );
}
