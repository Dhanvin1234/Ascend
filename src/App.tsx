import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { TabBar } from './components/TabBar';
import { RestTimer } from './components/RestTimer';
import { WorkoutBanner } from './components/WorkoutBanner';
import { PrCelebration } from './components/PrCelebration';
import { useActiveWorkout } from './hooks/useActiveWorkout';
import { useSettings } from './hooks/useSettings';
import { setHapticsEnabled } from './lib/haptics';
import { setSoundEnabled } from './lib/sound';
import Home from './pages/Home';
import WorkoutTab from './pages/WorkoutTab';
import Profile from './pages/Profile';
import Library from './pages/Library';
import Summary from './pages/Summary';
import RoutineEditor from './pages/RoutineEditor';
import Ranks from './pages/Ranks';
import Tools from './pages/Tools';
import SettingsPage from './pages/Settings';
import { Tour } from './components/Tour';
import { Onboarding } from './components/Onboarding';
import { Nudger } from './components/Nudger';
import { RankUp } from './components/RankUp';
import PlanCalendar from './pages/PlanCalendar';
import DayPlan from './pages/DayPlan';
import History from './pages/History';
import WorkoutDetail from './pages/WorkoutDetail';
import Progress from './pages/Progress';
import ExerciseProgress from './pages/ExerciseProgress';

function useThemeAndPrefs() {
  const s = useSettings();
  useEffect(() => {
    setHapticsEnabled(s.haptics);
    setSoundEnabled(s.sound);
  }, [s.haptics, s.sound]);
  useEffect(() => {
    const apply = () => {
      const light = s.theme === 'light' || (s.theme === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
      document.documentElement.classList.toggle('light', light);
      document.documentElement.classList.toggle('dark', !light);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#F7F5FF' : '#100E1F');
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [s.theme]);
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  useThemeAndPrefs();
  const active = useActiveWorkout();
  return (
    <HashRouter>
      <ScrollToTop />
      <Onboarding />
      <Tour />
      <Nudger />
      <RankUp />
      <main className="min-h-full">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/workout" element={<WorkoutTab />} />
          <Route path="/summary/:id" element={<Summary />} />
          <Route path="/routine/:id" element={<RoutineEditor />} />
          <Route path="/day/:day" element={<DayPlan />} />
          <Route path="/plan" element={<PlanCalendar />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/:id" element={<WorkoutDetail />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/progress/:id" element={<ExerciseProgress />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/library" element={<Library />} />
          <Route path="/profile/ranks" element={<Ranks />} />
          <Route path="/profile/tools" element={<Tools />} />
          <Route path="/profile/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {active && <WorkoutBanner workout={active} />}
      {active && <RestTimer workout={active} />}
      <PrCelebration />
      <TabBar />
    </HashRouter>
  );
}
