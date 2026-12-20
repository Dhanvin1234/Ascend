import { useLocation, useNavigate } from 'react-router-dom';
import type { Workout } from '../db/types';
import { useNow } from '../hooks/useNow';
import { formatDuration } from '../lib/calc/dates';

/** Minimised in-progress workout bar shown above the tab bar on other tabs. */
export function WorkoutBanner({ workout }: { workout: Workout }) {
  const loc = useLocation();
  const nav = useNavigate();
  const now = useNow(1000);
  if (loc.pathname === '/workout' || loc.pathname.startsWith('/day/')) return null;
  return (
    <button onClick={() => nav('/workout')}
      className="fixed inset-x-3 z-30 press flex items-center gap-3 h-14 px-4 rounded-2xl bg-accent text-accent-ink shadow-2xl"
      style={{ bottom: workout.restTimer ? 'calc(env(safe-area-inset-bottom) + 122px)' : 'calc(env(safe-area-inset-bottom) + 64px)' }}>
      <span className="h-2.5 w-2.5 rounded-full bg-accent-ink animate-pulse" />
      <span className="flex-1 text-left font-bold truncate">{workout.name}</span>
      <span className="tnum font-bold">{formatDuration(now - workout.startedAt)}</span>
    </button>
  );
}
