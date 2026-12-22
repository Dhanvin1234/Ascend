import { ACCENT } from '../lib/theme';
import { useEffect, useRef, useState } from 'react';
import type { Workout } from '../db/types';
import { useNow } from '../hooks/useNow';
import { mutate } from '../lib/workout';
import { playRestDone } from '../lib/sound';
import { haptic } from '../lib/haptics';
import { formatTime } from './NumInput';
import { Sheet } from './Sheet';
import { Button } from './ui';
import { Ring } from './Ring';
import { IconTimer } from './Icons';

/** Floating rest timer pill; state lives in the workout row so it survives reloads and locking. */
export function RestTimer({ workout }: { workout: Workout }) {
  const t = workout.restTimer;
  const now = useNow(250, !!t);
  const [open, setOpen] = useState(false);
  const firedFor = useRef<number | null>(null);
  const remaining = t ? Math.max(0, Math.ceil((t.endsAt - now) / 1000)) : 0;

  useEffect(() => {
    if (!t || remaining > 0 || firedFor.current === t.endsAt) return;
    firedFor.current = t.endsAt;
    // Only make noise if the timer ended recently (not when reopening the app much later).
    if (Date.now() - t.endsAt < 15000) {
      playRestDone();
      haptic([200, 100, 200]);
    }
    const id = setTimeout(() => { void mutate(workout.id, (w) => { if (w.restTimer?.endsAt === t.endsAt) w.restTimer = undefined; }); setOpen(false); }, 2500);
    return () => clearTimeout(id);
  }, [t, remaining, workout.id]);

  if (!t) return null;
  const adjust = (d: number) => mutate(workout.id, (w) => {
    if (!w.restTimer) return;
    w.restTimer.endsAt = Math.max(Date.now(), w.restTimer.endsAt + d * 1000);
    w.restTimer.totalSec = Math.max(1, w.restTimer.totalSec + d);
  });
  const skip = () => { void mutate(workout.id, (w) => { w.restTimer = undefined; }); setOpen(false); };
  const over = remaining === 0;
  const pct = t.totalSec ? remaining / t.totalSec : 0;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`fixed left-1/2 -translate-x-1/2 z-40 press flex items-center gap-2 h-12 pl-4 pr-5 rounded-full font-bold shadow-2xl ${over ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-fg border border-line'}`}
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 66px)', animation: over ? 'pulse-ring 1s infinite' : undefined }}
        aria-label="Rest timer"
      >
        <span className="relative h-6 w-6">
          <svg viewBox="0 0 24 24" className="-rotate-90 absolute inset-0">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" fill="none" />
            <circle cx="12" cy="12" r="10" stroke={over ? 'currentColor' : ACCENT} strokeWidth="3" fill="none" strokeDasharray={62.8} strokeDashoffset={62.8 * (1 - pct)} strokeLinecap="round" />
          </svg>
        </span>
        <span className="tnum text-[17px]">{over ? 'Rest over' : formatTime(remaining)}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Rest">
        <div className="flex flex-col items-center py-4">
          <Ring value={remaining} max={t.totalSec} size={220} stroke={14}>
            <IconTimer className="text-muted mb-1" size={22} />
            <div className="text-[52px] font-extrabold tnum leading-none">{formatTime(remaining)}</div>
            <div className="text-muted text-[14px] mt-2">of {formatTime(t.totalSec)}</div>
          </Ring>
          <div className="grid grid-cols-3 gap-3 w-full mt-8">
            <Button variant="secondary" onClick={() => adjust(-15)}>−15s</Button>
            <Button variant="secondary" onClick={() => adjust(15)}>+15s</Button>
            <Button onClick={skip}>Skip</Button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
