import { useEffect } from 'react';
import { notifyIfDue } from '../lib/reminders';

/** Checks for today's gym nudge when the app opens or comes back to the front. */
export function Nudger() {
  useEffect(() => {
    const check = () => { if (document.visibilityState === 'visible') void notifyIfDue().catch(() => {}); };
    check();
    document.addEventListener('visibilitychange', check);
    const t = setInterval(check, 5 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(t); };
  }, []);
  return null;
}
