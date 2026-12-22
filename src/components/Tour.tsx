import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useLayoutEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { updateSettings } from '../hooks/useSettings';
import { Buddy, type Mood } from './Buddy';
import { IconShare } from './Icons';

interface Step {
  route: string;
  target?: string; // data-tour id to spotlight
  title: string;
  text: string;
  install?: boolean;
}

const standalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

function steps(): Step[] {
  const all: Step[] = [
    { route: '/', title: 'Quick tour', text: 'Six quick stops to show you where everything is. Tap the glowing spot or Next to keep going.' },
    { route: '/workout', target: 'week', title: '1. Pick your split', text: 'Tap "Pick a split" for Push / Pull / Legs, Upper / Lower, Arnold, Batman and more. Or tap any day to choose its workout yourself.' },
    { route: '/workout', target: 'calendar', title: '2. Plan on the calendar', text: 'See every date of the month. Change a day for every week, or just once.' },
    { route: '/', target: 'today', title: "3. Start today's workout", text: 'Each day, open the app and tap the big button. It already knows which workout is today.' },
    { route: '/', title: '4. Log as you lift', text: 'Type the weight and reps for each set and tick the box when it\'s done. A rest timer starts on its own. Next week your numbers are filled in for you.' },
    { route: '/', target: 'tab-progress', title: '5. Watch yourself climb', text: 'History shows every workout. Progress has your PRs, charts, body weight and strength ranks.' },
    { route: '/', target: 'tab-profile', title: '6. Keep a backup', text: 'Tap Profile for Settings & backup, where you can export your data. You can replay this guide from Profile any time.' },
  ];
  return all.filter((s) => !s.install || !standalone());
}

const TOUR_MOODS: Mood[] = ['wink', 'happy', 'happy', 'hype', 'proud', 'flex', 'chill'];

/** First-run guided tour with spotlight, Back/Next and Skip. Shows while settings.onboarded is false. */
export function Tour() {
  const raw = useLiveQuery(() => db.settings.get('settings'), []);
  const show = raw !== undefined && !!raw.profileDone && raw.onboarded === false;
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const list = steps();
  const step = list[Math.min(i, list.length - 1)];

  useEffect(() => { if (show) setI(0); }, [show]);

  useEffect(() => {
    if (!show) return;
    nav(step.route);
  }, [show, i]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!show) return;
    setRect(null);
    if (!step.target) return;
    let tries = 0;
    let raf = 0;
    const timers: number[] = [];
    const find = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (el) {
        if (!step.target!.startsWith('tab-')) el.scrollIntoView({ block: 'center' });
        for (const ms of [60, 250, 500, 900]) timers.push(window.setTimeout(() => setRect(el.getBoundingClientRect()), ms));
        return;
      }
      if (tries++ < 60) raf = requestAnimationFrame(find);
    };
    raf = requestAnimationFrame(find);
    const onResize = () => { const el = document.querySelector(`[data-tour="${step.target}"]`); if (el) setRect(el.getBoundingClientRect()); };
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener('resize', onResize); };
  }, [show, i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!show) return null;
  const last = i >= list.length - 1;
  const finish = async (to = '/') => { await updateSettings({ onboarded: true }); nav(to); };
  const pad = 8;
  const cardTop = rect ? rect.top + rect.height / 2 > window.innerHeight * 0.5 : false;

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="App guide">
      {rect ? (
        <>
          <div className="absolute rounded-2xl border-2 border-accent transition-all duration-300 pointer-events-none"
            style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: '0 0 0 9999px rgba(0,0,0,.72)' }} />
          {/* The lit-up spot is tappable: it moves the guide on (the last one opens Profile). */}
          <button aria-label={`${step.title}: continue`} className="absolute rounded-2xl"
            style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
            onClick={() => (last ? finish(step.target === 'tab-profile' ? '/profile' : '/') : setI(i + 1))} />
        </>
      ) : (
        <div className="absolute inset-0 bg-black/75" />
      )}
      <div className={`absolute inset-x-4 ${cardTop ? 'top-[max(16px,env(safe-area-inset-top))]' : rect ? 'bottom-[calc(env(safe-area-inset-bottom)+16px)]' : 'top-1/2 -translate-y-1/2'}
        rounded-[24px] bg-surface border border-line p-5 shadow-2xl anim-page`}>
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">{list.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-accent' : 'w-1.5 bg-line'}`} />)}</div>
          {!last && <button className="text-muted text-[15px] font-semibold px-2 min-h-9" onClick={() => finish(location.hash.replace(/^#/, '') || '/')}>Skip guide</button>}
        </div>
        {step.install && <div className="mt-4 h-12 w-12 rounded-2xl bg-surface-2 text-info flex items-center justify-center"><IconShare size={26} /></div>}
        <div className="flex items-start gap-3 mt-3">
          <div className="shrink-0 -ml-1"><Buddy mood={TOUR_MOODS[i % TOUR_MOODS.length]} size={62} bob /></div>
          <div className="flex-1">
            <div className="text-[21px] font-extrabold leading-tight">{step.title}</div>
            <div className="text-muted text-[15px] mt-1.5 leading-snug">{step.text}</div>
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          {i > 0 && <button className="press flex-1 h-12 rounded-xl bg-surface-2 font-semibold" onClick={() => setI(i - 1)}>Back</button>}
          <button className="press flex-[2] h-12 rounded-xl bg-accent text-accent-ink font-extrabold" onClick={() => (last ? finish(step.target === 'tab-profile' ? '/profile' : '/') : setI(i + 1))}>
            {last ? "Let's go" : i === 0 ? 'Show me' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
