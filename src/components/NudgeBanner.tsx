import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { formatClock, pendingNudge } from '../lib/reminders';
import { dayKey } from '../lib/calc/dates';
import { useNow } from '../hooks/useNow';

/** In-app version of the gym reminder: shows after the reminder time on a training day you haven't trained yet. */
export function NudgeBanner() {
  const nav = useNavigate();
  const minute = Math.floor(useNow(30_000) / 60_000);
  const n = useLiveQuery(() => pendingNudge(), [minute]);
  if (!n) return null;
  return (
    <button onClick={() => nav(`/day/${dayKey(new Date())}`)} className="press mt-4 w-full text-left rounded-2xl px-4 py-3 bg-danger/15 border border-danger/40 flex items-center gap-3">
      <span className="text-[26px]">⏰</span>
      <div className="flex-1">
        <div className="font-extrabold text-[16px]">It's past {formatClock(n.time)}.</div>
        <div className="text-[14px]">{n.text}</div>
      </div>
    </button>
  );
}
