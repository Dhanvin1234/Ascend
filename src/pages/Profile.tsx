import { useNavigate } from 'react-router-dom';
import { Card, Page, SectionTitle } from '../components/ui';
import { IconBook, IconChevronRight, IconPlay, IconSettings, IconTools, IconTrophy } from '../components/Icons';
import { updateSettings } from '../hooks/useSettings';
import { InstallCard } from '../components/InstallCard';
import { useExercises } from '../components/ExerciseList';

export default function Profile() {
  const nav = useNavigate();
  const exercises = useExercises();
  const items = [
    { icon: <IconTrophy />, label: 'Strength ranks', to: '/profile/ranks' },
    { icon: <IconBook />, label: 'Exercise library', to: '/profile/library', detail: exercises ? `${exercises.length}` : '' },
    { icon: <IconTools />, label: 'Tools', to: '/profile/tools' },
    { icon: <IconSettings />, label: 'Settings & backup', to: '/profile/settings' },
  ];
  return (
    <Page title="Profile">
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
