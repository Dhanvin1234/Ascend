import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, DEFAULT_SETTINGS } from '../db/db';
import type { BuddyLook, Settings } from '../db/types';
import { Buddy, DEFAULT_BUDDY, type Mood } from './Buddy';
import { BuddyEditor } from './BuddyEditor';
import { updateSettings } from '../hooks/useSettings';
import { fromDisplay, toDisplay } from '../lib/calc/units';
import { dayKey } from '../lib/calc/dates';
import { uid } from '../lib/id';
import { SPLIT_TEMPLATES, applyTemplate, type SplitTemplate } from '../lib/weekPlan';
import { addRemindersToCalendar, askNotifications, formatClock, notifyState, trainingDaysLabel, type NotifyState } from '../lib/reminders';
import { isStandalone } from '../pwa';
import { haptic } from '../lib/haptics';
import { InstallCard } from './InstallCard';
import { CustomSplitEditor } from './CustomSplit';
import { IconCalendar, IconCheck, IconChevronLeft, IconTimer } from './Icons';

type StepId = 'welcome' | 'name' | 'buddy' | 'unit' | 'sex' | 'weight' | 'split' | 'remind' | 'install' | 'done';

/** First-run profile setup. Shown until settings.profileDone; everything else waits behind it. */
export function Onboarding() {
  const raw = useLiveQuery(() => db.settings.get('settings'), []);
  if (raw === undefined || raw.profileDone) return null;
  return <Wizard s={{ ...DEFAULT_SETTINGS, ...raw }} />;
}

function Wizard({ s }: { s: Settings }) {
  const nav = useNavigate();
  const steps: StepId[] = ['welcome', 'name', 'buddy', 'unit', 'sex', 'weight', 'split', 'remind', ...(isStandalone() ? [] : ['install' as const]), 'done'];
  const [i, setI] = useState(0);
  const step = steps[i];
  const lastBw = useLiveQuery(() => db.bodyWeights.orderBy('date').last(), []);
  const [name, setName] = useState(s.name ?? '');
  const [bw, setBw] = useState<number | undefined>();
  const [split, setSplit] = useState<SplitTemplate | null | undefined>(undefined);
  const [time, setTime] = useState(s.reminders?.time ?? '18:00');
  const [remind, setRemind] = useState(s.reminders?.enabled ?? true);
  const [notif, setNotif] = useState<NotifyState>(notifyState());
  const [calDone, setCalDone] = useState(false);
  const [custom, setCustom] = useState(false);
  const [look, setLook] = useState<BuddyLook>(s.buddy ?? DEFAULT_BUDDY);

  useEffect(() => { if (bw === undefined && lastBw) setBw(toDisplay(lastBw.weightKg, s.unit)); }, [lastBw]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => { haptic(8); setI((v) => Math.min(steps.length - 1, v + 1)); };
  const back = () => setI((v) => Math.max(0, v - 1));
  const hasPlan = (s.weekPlan ?? []).some(Boolean);

  async function saveWeight() {
    if (!bw) return;
    const date = dayKey(Date.now());
    const ex = await db.bodyWeights.where('date').equals(date).first();
    await db.bodyWeights.put({ id: ex?.id ?? uid(), date, weightKg: fromDisplay(bw, s.unit) });
  }

  async function finish(tour: boolean) {
    await updateSettings({ name: name.trim(), profileDone: true, reminders: { enabled: remind, time }, onboarded: !tour });
    nav('/');
  }

  const canNext: Record<StepId, boolean> = {
    welcome: true, name: name.trim().length > 0, buddy: true, unit: true, sex: !!s.sex, weight: !!bw && bw > 20, split: split !== undefined || hasPlan, remind: true, install: true, done: true,
  };

  let body: ReactNode;
  let cta = 'Next';
  let onCta: () => void | Promise<void> = next;
  switch (step) {
    case 'welcome':
      body = (
        <div className="flex flex-col items-center text-center pt-10">
          <div className="anim-pop"><Buddy mood="hype" size={150} look={look} bob /></div>
          <h1 className="text-[34px] font-black tracking-tight mt-4 leading-tight">Yo! Welcome to<br /><span className="text-grad">Potty Off</span></h1>
          <p className="text-muted text-[17px] mt-3 max-w-[310px]">I'm your gym buddy. Let's build your profile in about a minute, so I can plan your week, rank your lifts and get you to the gym.</p>
          <div className="mt-8 grid gap-2 text-left w-full max-w-[320px]">
            {['Your name and units', 'Body weight for strength ranks', 'Your weekly split', 'Gym reminders'].map((t, k) => (
              <div key={t} className="flex items-center gap-3 rounded-2xl bg-surface border border-line px-4 h-12"><span className="h-6 w-6 rounded-full bg-accent/15 text-accent text-[13px] font-extrabold flex items-center justify-center">{k + 1}</span><span className="font-semibold">{t}</span></div>
            ))}
          </div>
        </div>
      );
      cta = "Let's go";
      break;
    case 'name':
      body = (
        <Q mood="wink" title="What should we call you?" hint="This is just for your greeting. It never leaves your phone.">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) next(); }}
            placeholder="Your name" aria-label="Your name" maxLength={30}
            className="w-full h-16 rounded-2xl bg-surface-2 px-5 outline-none text-[24px] font-bold border-2 border-transparent focus:border-accent" />
        </Q>
      );
      onCta = async () => { await updateSettings({ name: name.trim() }); next(); };
      break;
    case 'buddy':
      body = (
        <Q hideBuddy title="Make your buddy" hint="This little legend cheers you on, gives you tips and yells at you when you skip.">
          <BuddyEditor look={look} onChange={(l) => { setLook(l); void updateSettings({ buddy: l }); }} />
        </Q>
      );
      break;
    case 'unit':
      body = (
        <Q title={`Nice to meet you, ${name.trim()}. Kilos or pounds?`} hint="You can switch any time. Your history converts automatically.">
          <div className="grid grid-cols-2 gap-3">
            <Tile active={s.unit === 'kg'} onClick={() => updateSettings({ unit: 'kg' })} big="kg" small="Kilograms" />
            <Tile active={s.unit === 'lb'} onClick={() => updateSettings({ unit: 'lb' })} big="lb" small="Pounds" />
          </div>
        </Q>
      );
      break;
    case 'sex':
      body = (
        <Q mood="proud" title="Which strength standards should we use?" hint="Ranks compare your lifts with typical standards for your sex and body weight.">
          <div className="grid grid-cols-2 gap-3">
            <Tile active={s.sex === 'male'} onClick={() => updateSettings({ sex: 'male' })} big="♂" small="Male" />
            <Tile active={s.sex === 'female'} onClick={() => updateSettings({ sex: 'female' })} big="♀" small="Female" />
          </div>
        </Q>
      );
      break;
    case 'weight': {
      const stepSize = s.unit === 'kg' ? 0.5 : 1;
      body = (
        <Q mood="flex" title="How much do you weigh?" hint="Used for your strength ranks. Update it any time in Progress.">
          <div className="flex items-center gap-3">
            <button aria-label="Less" className="press h-16 w-16 rounded-2xl bg-surface-2 text-[30px] font-bold" onClick={() => setBw((v) => Math.max(20, +((v ?? (s.unit === 'kg' ? 75 : 165)) - stepSize).toFixed(1)))}>−</button>
            <div className="flex-1 h-20 rounded-2xl bg-surface-2 border-2 border-accent flex items-center justify-center gap-2">
              <input inputMode="decimal" aria-label="Body weight" value={bw ?? ''} placeholder={s.unit === 'kg' ? '75' : '165'}
                onChange={(e) => { const v = parseFloat(e.target.value.replace(',', '.')); setBw(Number.isFinite(v) ? v : undefined); }}
                className="w-32 bg-transparent text-center text-[40px] font-black outline-none tnum" />
              <span className="text-muted text-[20px] font-bold">{s.unit}</span>
            </div>
            <button aria-label="More" className="press h-16 w-16 rounded-2xl bg-surface-2 text-[30px] font-bold" onClick={() => setBw((v) => +((v ?? (s.unit === 'kg' ? 75 : 165)) + stepSize).toFixed(1))}>+</button>
          </div>
        </Q>
      );
      onCta = async () => { await saveWeight(); next(); };
      break;
    }
    case 'split':
      if (custom) {
        body = (
          <Q hideBuddy title="Build your split" hint="Pick a workout for each day, or make a new one. Leave a day on Rest to take it off.">
            <CustomSplitEditor initial={{ name: `${name.trim() || 'My'}'s split`, days: s.weekPlan ?? Array(7).fill(null) }} saveLabel="Use this split"
              onSaved={(n) => { setCustom(false); setSplit({ name: n, description: '', days: [] }); next(); }} />
          </Q>
        );
        onCta = () => setCustom(false);
        cta = 'Back to ready-made splits';
        break;
      }
      body = (
        <Q mood="hype" title="How do you want to train?" hint="Pick a split and your week fills in. You can change any day later.">
          <div className="space-y-2">
            {SPLIT_TEMPLATES.map((t) => {
              const on = split?.name === t.name;
              return (
                <button key={t.name} onClick={() => { haptic(6); setSplit(t); }} aria-pressed={on}
                  className={`press w-full text-left rounded-2xl px-4 py-3 border-2 ${on ? 'border-accent bg-accent/10' : 'border-transparent bg-surface-2'}`}>
                  <div className="flex items-center justify-between"><div className="font-bold">{t.name}</div>{on && <IconCheck size={18} strokeWidth={3} className="text-accent" />}</div>
                  <div className="text-muted text-[13px]">{t.description}</div>
                  <div className="flex gap-1 mt-2">{t.days.map((d, k) => <span key={k} className={`flex-1 h-1.5 rounded-full ${d ? 'bg-accent' : 'bg-line'}`} />)}</div>
                </button>
              );
            })}
            <button onClick={() => setCustom(true)} className="press w-full text-left rounded-2xl px-4 py-3 border-2 border-dashed border-accent/60">
              <div className="font-extrabold text-accent">Build a custom split</div>
              <div className="text-muted text-[13px]">Choose what you train each day yourself.</div>
            </button>
            <button onClick={() => setSplit(null)} aria-pressed={split === null}
              className={`press w-full text-left rounded-2xl px-4 py-3 border-2 ${split === null ? 'border-accent bg-accent/10' : 'border-transparent bg-surface-2'}`}>
              <div className="font-bold">{hasPlan ? 'Keep my current week' : "I'll set it up myself"}</div>
              <div className="text-muted text-[13px]">{hasPlan ? `Training ${trainingDaysLabel(s.weekPlan)}` : 'Pick workouts for each day on the Workout tab later.'}</div>
            </button>
          </div>
        </Q>
      );
      onCta = async () => { if (split && split.days.length) await applyTemplate(split); next(); };
      break;
    case 'remind': {
      const planned = (s.weekPlan ?? []).some(Boolean);
      body = (
        <Q mood="mad" title="When should we get you to the gym?" hint={planned ? `On your training days (${trainingDaysLabel(s.weekPlan)}).` : 'On the days you plan a workout.'}>
          <div className="rounded-2xl bg-surface-2 p-4 flex items-center gap-3">
            <IconTimer size={26} className="text-accent" />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value || '18:00')} aria-label="Reminder time"
              className="flex-1 bg-transparent text-[32px] font-black outline-none tnum [color-scheme:dark]" />
          </div>
          <div className="mt-4 space-y-2">
            <button disabled={!planned} onClick={async () => { await updateSettings({ reminders: { enabled: true, time } }); setRemind(true); setCalDone(await addRemindersToCalendar()); }}
              className={`press w-full min-h-14 rounded-2xl px-4 flex items-center gap-3 text-left disabled:opacity-40 ${calDone ? 'bg-accent/15 text-accent' : 'bg-accent text-accent-ink'}`}>
              {calDone ? <IconCheck size={22} strokeWidth={3} /> : <IconCalendar size={22} />}
              <div><div className="font-extrabold">{calDone ? 'Sent to Calendar' : 'Add reminders to my Calendar'}</div><div className="text-[12.5px] opacity-80">{calDone ? 'Tap "Add All" if your phone asks.' : 'Works even when the app is closed'}</div></div>
            </button>
            <button disabled={notif === 'granted' || notif === 'denied' || notif === 'unsupported'} onClick={async () => { setRemind(true); setNotif(notif === 'needs-install' ? notif : await askNotifications()); }}
              className={`press w-full min-h-14 rounded-2xl px-4 flex items-center gap-3 text-left bg-surface-2 disabled:opacity-60`}>
              <span className="text-[20px]">🔔</span>
              <div><div className="font-bold">{notif === 'granted' ? 'Notifications on' : notif === 'denied' ? 'Notifications are blocked' : 'Turn on notifications'}</div>
                <div className="text-muted text-[12.5px]">{notif === 'needs-install' ? 'Add the app to your Home Screen first, then turn these on in Settings.' : notif === 'denied' ? 'Allow them in iPhone Settings → Notifications.' : 'A nudge when you open the app and still haven\'t trained.'}</div></div>
            </button>
          </div>
          <label className="flex items-center gap-3 mt-4 text-[15px]">
            <input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} className="h-5 w-5 accent-[var(--color-accent)]" />
            Remind me on training days
          </label>
        </Q>
      );
      onCta = async () => { await updateSettings({ reminders: { enabled: remind, time } }); next(); };
      break;
    }
    case 'install':
      body = (
        <Q title="Put it on your Home Screen" hint="Then it opens like a real app, works offline in the gym, and can send you notifications.">
          <InstallCard dismissible={false} />
        </Q>
      );
      cta = "Done, or I'll do it later";
      break;
    case 'done': {
      const planName = split?.name ?? (hasPlan ? 'Your own week' : 'Not set yet');
      body = (
        <div className="text-center pt-6">
          <div className="anim-pop inline-block"><Buddy mood="flex" size={150} look={look} bob /></div>
          <h1 className="text-[30px] font-black mt-5 leading-tight">You're all set, {name.trim()}.</h1>
          <p className="text-muted text-[16px] mt-2">Everyone starts at Foothill. Time to climb.</p>
          <div className="mt-6 rounded-2xl bg-surface border border-line divide-y divide-line text-left">
            {[
              ['Units', s.unit],
              ['Body weight', bw ? `${bw} ${s.unit}` : '–'],
              ['Split', planName],
              ['Training days', trainingDaysLabel(s.weekPlan)],
              ['Reminders', remind ? `${formatClock(time)} on training days` : 'Off'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between px-4 h-12 items-center"><span className="text-muted">{k}</span><span className="font-semibold">{v}</span></div>
            ))}
          </div>
          <div className="text-muted text-[13px] mt-3">Change any of this later in Profile.</div>
        </div>
      );
      cta = 'Show me around';
      onCta = () => finish(true);
      break;
    }
  }

  const progress = i / (steps.length - 1);
  return (
    <div className="fixed inset-0 z-[110] bg-bg flex flex-col pt-safe" role="dialog" aria-modal="true" aria-label="Set up your profile">
      <div className="px-5 pt-3 flex items-center gap-3 min-h-12">
        {i > 0 && step !== 'done' ? <button aria-label="Back" onClick={back} className="h-10 w-10 -ml-2 flex items-center justify-center text-accent"><IconChevronLeft /></button> : <span className="w-8" />}
        <div className="flex-1 h-2 rounded-full bg-surface-2 overflow-hidden"><div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${Math.max(4, progress * 100)}%` }} /></div>
        <span className="text-muted text-[12px] font-bold tnum w-10 text-right">{i + 1}/{steps.length}</span>
      </div>
      <div key={step} className="flex-1 overflow-y-auto px-5 pb-6 anim-page">{body}</div>
      <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3 border-t border-line bg-bg space-y-2">
        <button disabled={!canNext[step]} onClick={() => void onCta()}
          className={`press w-full h-14 rounded-2xl text-[18px] font-extrabold disabled:opacity-35 ${step === 'split' && custom ? 'bg-surface-2 text-fg !text-[16px] h-12' : 'bg-accent text-accent-ink'}`}>{cta}</button>
        {step === 'done' && <button onClick={() => finish(false)} className="w-full h-11 text-[15px] font-semibold text-muted">Skip the tour, start training</button>}
        {step === 'remind' && <button onClick={async () => { setRemind(false); await updateSettings({ reminders: { enabled: false, time } }); next(); }} className="w-full h-11 text-[15px] font-semibold text-muted">No reminders for now</button>}
      </div>
    </div>
  );
}

function Q({ title, hint, children, mood = 'happy', hideBuddy }: { title: string; hint?: string; children: ReactNode; mood?: Mood; hideBuddy?: boolean }) {
  return (
    <div className="pt-4">
      {!hideBuddy && <div className="mb-1 -ml-1"><Buddy mood={mood} size={64} bob /></div>}
      <h2 className="text-[28px] font-black leading-tight tracking-tight">{title}</h2>
      {hint && <p className="text-muted text-[15px] mt-2 mb-6">{hint}</p>}
      {children}
    </div>
  );
}

function Tile({ active, onClick, big, small }: { active: boolean; onClick: () => void; big: string; small: string }) {
  return (
    <button aria-pressed={active} onClick={() => { haptic(6); onClick(); }}
      className={`press h-36 rounded-3xl border-2 flex flex-col items-center justify-center gap-1 ${active ? 'border-accent bg-accent/10' : 'border-transparent bg-surface-2'}`}>
      <span className={`text-[44px] font-black leading-none ${active ? 'text-accent' : ''}`}>{big}</span>
      <span className="font-semibold text-[15px]">{small}</span>
      {active && <IconCheck size={18} strokeWidth={3} className="text-accent" />}
    </button>
  );
}
