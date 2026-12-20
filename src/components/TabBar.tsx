import { NavLink } from 'react-router-dom';
import { IconCalendar, IconChart, IconDumbbell, IconHome, IconUser } from './Icons';
import { haptic } from '../lib/haptics';

const tabs = [
  { to: '/', label: 'Home', Icon: IconHome, end: true },
  { to: '/workout', label: 'Workout', Icon: IconDumbbell },
  { to: '/history', label: 'History', Icon: IconCalendar },
  { to: '/progress', label: 'Progress', Icon: IconChart },
  { to: '/profile', label: 'Profile', Icon: IconUser },
];

export function TabBar() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-bg/85 backdrop-blur-xl border-t border-line pb-safe">
      <div className="flex">
        {tabs.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            data-tour={`tab-${label.toLowerCase()}`}
            to={to}
            end={end}
            onClick={() => haptic(5)}
            className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 h-[54px] text-[10.5px] font-semibold ${isActive ? 'text-accent' : 'text-muted'}`}
          >
            <Icon size={25} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
