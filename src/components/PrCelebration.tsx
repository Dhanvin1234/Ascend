import { ACCENT } from '../lib/theme';
import { useEffect, useState } from 'react';
import { onPr } from '../lib/events';
import { PR_LABELS } from '../lib/calc/prs';
import { playPr } from '../lib/sound';
import { haptic } from '../lib/haptics';
import { useSettings } from '../hooks/useSettings';
import { formatWeight } from '../lib/calc/units';
import { IconTrophy } from './Icons';

const COLORS = [ACCENT, '#4FD1C5', '#F6AD55', '#9F7AEA', '#FF6B6B', '#63B3ED'];

export function PrCelebration() {
  const settings = useSettings();
  const [evt, setEvt] = useState<{ exerciseName: string; hits: { type: string; value: number }[]; key: number } | null>(null);
  useEffect(() => onPr((e) => {
    setEvt({ ...e, key: Date.now() });
    playPr();
    haptic([30, 50, 30, 50, 60]);
  }), []);
  useEffect(() => {
    if (!evt) return;
    const t = setTimeout(() => setEvt(null), 3200);
    return () => clearTimeout(t);
  }, [evt]);
  if (!evt) return null;
  const pieces = Array.from({ length: 36 }, (_, i) => i);
  return (
    <div key={evt.key} className="fixed inset-0 z-[60] pointer-events-none flex items-start justify-center pt-[22vh]">
      <style>{`@keyframes confetti{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r));opacity:0}}`}</style>
      {pieces.map((i) => {
        const angle = (i / pieces.length) * Math.PI * 2;
        const dist = 140 + (i % 5) * 30;
        return (
          <span key={i} className="absolute top-[26vh] left-1/2 h-2.5 w-1.5 rounded-sm"
            style={{
              background: COLORS[i % COLORS.length],
              ['--dx' as string]: `${Math.cos(angle) * dist}px`,
              ['--dy' as string]: `${Math.sin(angle) * dist + 120}px`,
              ['--r' as string]: `${(i * 47) % 720}deg`,
              animation: `confetti 1.6s cubic-bezier(.1,.7,.3,1) forwards`,
            }} />
        );
      })}
      <div className="anim-pop pointer-events-auto mx-6 rounded-[24px] bg-surface border border-accent/50 shadow-2xl px-6 py-5 text-center" onClick={() => setEvt(null)}>
        <div className="mx-auto h-14 w-14 rounded-full bg-accent text-accent-ink flex items-center justify-center"><IconTrophy size={30} /></div>
        <div className="text-accent font-extrabold text-[13px] uppercase tracking-[.12em] mt-3">New personal record</div>
        <div className="text-[20px] font-extrabold mt-1">{evt.exerciseName}</div>
        <div className="mt-2 space-y-0.5">
          {evt.hits.map((h) => (
            <div key={h.type} className="text-[15px]"><span className="text-muted">{PR_LABELS[h.type as keyof typeof PR_LABELS]}:</span>{' '}
              <span className="font-bold tnum">{h.type === 'reps' ? `${h.value} reps` : formatWeight(h.value, settings.unit)}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
