import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Buddy } from '../components/Buddy';
import { BuddyEditor } from '../components/BuddyEditor';
import { Sheet } from '../components/Sheet';
import { Card, Page, SectionTitle } from '../components/ui';
import { IconBook, IconChevronRight, IconPlay, IconSettings, IconTools, IconTrophy } from '../components/Icons';
import { updateSettings, useSettings } from '../hooks/useSettings';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { formatWeight } from '../lib/calc/units';
import { formatClock } from '../lib/reminders';
import { InstallCard } from '../components/InstallCard';
import { useExercises } from '../components/ExerciseList';

export default function Profile() {
  const nav = useNavigate();
  const exercises = useExercises();
  const s = useSettings();
  const [editing, setEditing] = useState(false);
  const bw = useLiveQuery(() => db.bodyWeights.orderBy('date').last(), []);
  const items = [
    { icon: <IconTrophy />, label: 'Strength ranks', to: '/profile/ranks' },
    { icon: <IconBook />, label: 'Exercise library', to: '/profile/library', detail: exercises ? `${exercises.length}` : '' },
    { icon: <IconTools />, label: 'Tools', to: '/profile/tools' },
    { icon: <IconSettings />, label: 'Settings & backup', to: '/profile/settings' },
  ];
  return (
    <Page title="Profile">
      <Card className="flex items-center gap-4 mt-2">
        <button aria-label="Edit your buddy" onClick={() => setEditing(true)} className="h-20 w-20 rounded-full bg-gradient-to-b from-violet/30 to-accent/10 flex items-end justify-center overflow-hidden"><Buddy size={84} mood="happy" /></button>
        <div className="flex-1 min-w-0">
          <div className="text-[22px] font-extrabold truncate">{s.name || 'Your profile'}</div>
          <div className="text-muted text-[14px]">{[s.sex === 'male' ? 'Male' : s.sex === 'female' ? 'Female' : null, bw ? formatWeight(bw.weightKg, s.unit) : null, s.reminders?.enabled ? `Reminders ${formatClock(s.reminders.time)}` : null].filter(Boolean).join(' · ')}</div>
        </div>
        <button className="text-accent font-semibold text-[15px] px-2 h-10" onClick={() => updateSettings({ profileDone: false })}>Edit</button>
      </Card>
      <SectionTitle>You</SectionTitle>
      <Card className="p-0 divide-y divide-line overflow-hidden">
        {items.map((it) => (
          <button key={it.to} onClick={() => nav(it.to)} className="press w-full flex items-center gap-3 px-4 min-h-14 text-left">
            <span className="text-accent">{it.icon}</span>
            <span className="flex-1 font-semibold">{it.label}</span>
            {it.detail && <span className="text-muted tnum">{it.detail}</span>}
            <IconChevronRight className="text-muted" size={20} />
          </button>
        ))}
      </Card>
      <InstallCard dismissible={false} />
      <Sheet open={editing} onClose={() => setEditing(false)} title="Your buddy" tall>
        <BuddyEditor look={s.buddy} onChange={(l) => updateSettings({ buddy: l })} />
        <button className="press mt-6 w-full h-12 rounded-2xl bg-accent text-accent-ink font-extrabold" onClick={() => setEditing(false)}>Looks good</button>
      </Sheet>
      <SectionTitle>Help</SectionTitle>
      <Card className="p-0 overflow-hidden">
        <button onClick={() => updateSettings({ onboarded: false })} className="press w-full flex items-center gap-3 px-4 min-h-14 text-left">
          <span className="text-accent"><IconPlay /></span>
          <span className="flex-1 font-semibold">Replay the app guide</span>
          <IconChevronRight className="text-muted" size={20} />
        </button>
      </Card>
    </Page>
  );
}
