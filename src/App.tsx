import {useEffect} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {HStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Icon} from '@astryxdesign/core/Icon';
import {Dumbbell, House, MessageCircle, Moon, SlidersHorizontal, Sun, TrendingUp, Utensils} from 'lucide-react';
import {addDays, dayLabel, today} from './lib/dates';
import {useStore} from './lib/store';
import {useRoute, type View} from './lib/ui';
import {useCelebrations} from './lib/celebrations';
import Home from './pages/Home';
import Workout from './pages/Workout';
import Diet from './pages/Diet';
import Progress from './pages/Progress';
import Coach from './pages/Coach';
import Goals from './pages/Goals';
import LiveWorkout from './pages/LiveWorkout';

const NAV: [View, string, typeof House][] = [
  ['home', 'Home', House],
  ['workout', 'Workout', Dumbbell],
  ['diet', 'Diet', Utensils],
  ['progress', 'Progress', TrendingUp],
  ['coach', 'Coach', MessageCircle],
  ['goals', 'Goals', SlidersHorizontal],
];

const PAGES: Record<View, () => React.ReactNode> = {
  home: Home,
  workout: Workout,
  diet: Diet,
  progress: Progress,
  coach: Coach,
  goals: Goals,
};

function DateNav() {
  const {cur, setCur} = useStore();
  return (
    <HStack gap={1} vAlign="center">
      <IconButton label="Previous day" variant="ghost" icon={<Icon icon="chevronLeft" />} onClick={() => setCur(addDays(cur, -1))} />
      <Button
        label={dayLabel(cur)}
        variant="ghost"
        tooltip={cur === today() ? undefined : 'Jump to today'}
        onClick={() => setCur(today())}
      />
      <IconButton label="Next day" variant="ghost" icon={<Icon icon="chevronRight" />} onClick={() => setCur(addDays(cur, 1))} />
    </HStack>
  );
}

export default function App({mode, onToggleMode}: {mode: 'light' | 'dark'; onToggleMode: () => void}) {
  const {view} = useRoute();
  useCelebrations();
  useEffect(() => {
    document.title = view === 'home' ? 'FITCORE' : `${NAV.find(n => n[0] === view)![1]} · FITCORE`;
  }, [view]);
  const Page = PAGES[view];
  return (
    <>
      <AppShell
        topNav={
          <TopNav
            heading={<TopNavHeading heading="FITCORE" headingHref="#home" logo={<img src="./icon.svg" alt="" width={28} height={28} />} />}
            startContent={NAV.map(([v, label, I]) => (
              <TopNavItem key={v} label={label} href={'#' + v} isSelected={view === v} icon={<Icon icon={I} />} />
            ))}
            endContent={
              <HStack gap={1} vAlign="center">
                <DateNav />
                <IconButton
                  label={mode === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                  variant="ghost"
                  icon={<Icon icon={mode === 'light' ? Moon : Sun} />}
                  onClick={onToggleMode}
                />
              </HStack>
            }
          />
        }>
        <Layout
          contentWidth={960}
          content={
            <LayoutContent padding={4}>
              <Page />
            </LayoutContent>
          }
        />
      </AppShell>
      <LiveWorkout />
    </>
  );
}
