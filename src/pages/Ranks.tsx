import { useState } from 'react';
import { db } from '../db/db';
import { useRanks } from '../hooks/useRanks';
import { useSettings, updateSettings } from '../hooks/useSettings';
import { TIERS, TIER_COLORS, RANK_LIFT_LABELS, STANDARDS } from '../lib/calc/ranks';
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

export default function Ranks() {
  const ranks = useRanks();
  const { unit } = useSettings();
  const [showTable, setShowTable] = useState(false);
  if (!ranks) return null;
  const needsSetup = !ranks.sex || !ranks.bodyWeightKg;
  return (
    <Page back="Profile" title="Strength ranks" subtitle="Based on your best estimated 1RM in the last 90 days, relative to body weight.">
      {needsSetup ? <RankSetup /> : (
        <>
          {ranks.overall ? (
            <Card className="flex flex-col items-center text-center py-6">
              <div className="anim-pop"><TierBadge tier={ranks.overall.tier} size={104} /></div>
              <div className="text-muted text-[13px] font-bold uppercase tracking-[.12em] mt-3">Overall rank</div>
              <div className="text-[34px] font-extrabold leading-tight" style={{ color: TIER_COLORS[ranks.overall.tier] }}>{ranks.overall.tier}</div>
              <div className="w-full mt-4"><ProgressBar value={ranks.overall.progress} color={TIER_COLORS[ranks.overall.tier]} /></div>
              <div className="text-muted text-[13px] mt-2">
                {ranks.overall.tierIndex < TIERS.length - 1 ? `${Math.round(ranks.overall.progress * 100)}% of the way to ${TIERS[ranks.overall.tierIndex + 1]} · ${ranks.overall.lifts} of 5 lifts ranked` : 'Top tier. Hold the summit.'}
              </div>
            </Card>
          ) : (
            <Card className="text-center text-muted py-8">Log any of the five main lifts to get ranked.</Card>
          )}

          <SectionTitle>Lifts</SectionTitle>
          <div className="space-y-3">
            {ranks.lifts.map((l) => (
              <Card key={l.lift}>
                <div className="flex items-center gap-3">
                  <TierBadge tier={l.tier} size={52} />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-[17px]">{RANK_LIFT_LABELS[l.lift]}</div>
                    <div className="text-[14px]"><span className="font-bold" style={{ color: TIER_COLORS[l.tier] }}>{l.tier}</span>
                      <span className="text-muted"> · {formatWeight(l.oneRmKg, unit)} est. 1RM · {l.ratio.toFixed(2)}× BW</span></div>
                  </div>
                </div>
                <div className="mt-3"><ProgressBar value={l.progress} color={TIER_COLORS[l.tier]} /></div>
                <div className="text-muted text-[13px] mt-1.5">
                  {l.nextTier ? `${formatWeight(Math.max(0, l.nextTargetKg! - l.oneRmKg), unit)} more to ${l.nextTier} (${formatWeight(l.nextTargetKg!, unit)})` : 'Apex reached.'}
                </div>
              </Card>
            ))}
            {ranks.missing.map((m) => (
              <Card key={m} className="flex items-center gap-3 opacity-70">
                <TierBadge tier="Foothill" size={52} locked />
                <div><div className="font-bold">{RANK_LIFT_LABELS[m]}</div><div className="text-muted text-[14px]">Log it to unlock a rank</div></div>
              </Card>
            ))}
          </div>

          <SectionTitle right={<button className="text-accent text-[14px] font-semibold" onClick={() => setShowTable(!showTable)}>{showTable ? 'Hide' : 'Show'}</button>}>Tier thresholds</SectionTitle>
          {showTable && ranks.sex && (
            <Card className="overflow-x-auto p-3">
              <table className="w-full text-[12px] tnum">
                <thead><tr className="text-muted"><th className="text-left font-semibold py-1">× BW</th>{TIERS.slice(1).map((t) => <th key={t} className="font-semibold px-1" style={{ color: TIER_COLORS[t] }}>{t}</th>)}</tr></thead>
                <tbody>
                  {Object.entries(STANDARDS[ranks.sex]).map(([lift, th]) => (
                    <tr key={lift} className="border-t border-line"><td className="py-1.5 pr-1">{RANK_LIFT_LABELS[lift as keyof typeof RANK_LIFT_LABELS]}</td>{th.map((v, i) => <td key={i} className="text-center">{v.toFixed(2)}</td>)}</tr>
                  ))}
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
