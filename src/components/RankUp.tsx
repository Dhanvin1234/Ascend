import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRanks } from '../hooks/useRanks';
import { RANK_GROUP_LABELS, TIER_COLORS, division, type RankGroup, type Tier } from '../lib/calc/ranks';
import { playPr } from '../lib/sound';
import { haptic } from '../lib/haptics';
import { TierBadge } from './TierBadge';
import { Buddy } from './Buddy';

const KEY = 'ascend.rankSeen';
interface Seen { overall?: number; groups?: Partial<Record<RankGroup, number>> }
interface Event { title: string; from?: string; to: string; tier: Tier; division?: 'I' | 'II' | 'III' }

/** Full-screen celebration when the overall division or a muscle group's tier goes up (checked outside workouts). */
export function RankUp() {
  const loc = useLocation();
  const active = loc.pathname.startsWith('/day/') || loc.pathname === '/workout' || loc.pathname.startsWith('/summary/');
  return active ? null : <RankUpInner />;
}

function RankUpInner() {
  const ranks = useRanks();
  const nav = useNavigate();
  const [evt, setEvt] = useState<Event | null>(null);

  useEffect(() => {
    if (!ranks || evt) return;
    let seen: Seen | null = null;
    try { seen = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* ignore */ }
    const now: Seen = { overall: ranks.overall ? division(ranks.overall.score).step : undefined, groups: Object.fromEntries(ranks.groups.map((g) => [g.group, g.tierIndex])) };
    localStorage.setItem(KEY, JSON.stringify(now));
    if (!seen) return; // first look: just remember where you are
    if (ranks.overall && now.overall !== undefined && (seen.overall === undefined || now.overall > seen.overall)) {
      const d = division(ranks.overall.score);
      const prev = seen.overall !== undefined ? divisionLabel(seen.overall) : undefined;
      setEvt({ title: seen.overall === undefined ? 'You are ranked!' : 'Rank up!', from: prev, to: d.label, tier: d.tier, division: d.division });
      return;
    }
    for (const g of ranks.groups) {
      const before = seen.groups?.[g.group];
      if (before !== undefined && g.tierIndex > before) {
        const d = division(g.score);
        setEvt({ title: `${RANK_GROUP_LABELS[g.group]} ranked up!`, to: d.label, tier: d.tier, division: d.division });
        return;
      }
    }
  }, [ranks]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (evt) { playPr(); haptic([40, 60, 40, 60, 120]); } }, [evt]);
  if (!evt) return null;
  const c = TIER_COLORS[evt.tier];
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0a0816]/95 backdrop-blur-md anim-fade" onClick={() => setEvt(null)} role="dialog" aria-label="Rank up">
      <div className="absolute h-[620px] w-[620px] rank-rays opacity-60 pointer-events-none"
        style={{ background: `repeating-conic-gradient(from 0deg, ${c}55 0deg 7deg, transparent 7deg 20deg)`, maskImage: 'radial-gradient(circle, #000 15%, transparent 60%)', WebkitMaskImage: 'radial-gradient(circle, #000 15%, transparent 60%)' }} />
      <div className="relative text-center px-8">
        <div className="text-[13px] font-extrabold uppercase tracking-[.2em]" style={{ color: c }}>{evt.title}</div>
        <div className="relative mt-4 inline-block">
          <div className="anim-pop"><TierBadge tier={evt.tier} division={evt.division} size={180} glow /></div>
          <div className="absolute -right-16 -bottom-6"><Buddy mood="flex" size={100} bob /></div>
        </div>
        {evt.from && <div className="text-muted text-[16px] font-semibold mt-3 line-through decoration-2">{evt.from}</div>}
        <div className="text-[44px] font-black leading-none mt-1 tracking-tight" style={{ color: c }}>{evt.to}</div>
        <div className="flex gap-3 mt-8 justify-center">
          <button className="press h-12 px-6 rounded-xl bg-surface-2 font-semibold" onClick={() => setEvt(null)}>Nice</button>
          <button className="press h-12 px-6 rounded-xl font-extrabold text-accent-ink" style={{ background: c }} onClick={(e) => { e.stopPropagation(); setEvt(null); nav('/profile/ranks'); }}>See ranks</button>
        </div>
      </div>
    </div>
  );
}

function divisionLabel(step: number): string {
  // step = tierIndex * 3 + division index; reuse division() with a score in the middle of that division
  return division(Math.floor(step / 3) + ((step % 3) + 0.5) / 3).label;
}
