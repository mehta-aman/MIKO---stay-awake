import { useRouter } from 'expo-router';

import { MikoTabBar, type MikoTabDefinition } from '@/components';

export type ProtectedTabKey = 'home' | 'explore' | 'log' | 'insights' | 'sessions';

const TAB_ITEMS: readonly MikoTabDefinition[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'explore', label: 'Explore', icon: 'compass-outline', activeIcon: 'compass' },
  { key: 'log', label: 'Log', icon: 'add', activeIcon: 'add', isProminent: true },
  { key: 'insights', label: 'Insights', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
  { key: 'sessions', label: 'Sessions', icon: 'time-outline', activeIcon: 'time' },
];

const TAB_ROUTES: Record<ProtectedTabKey, string> = {
  home: '/(protected)/home',
  explore: '/(protected)/explore',
  log: '/(protected)/sessions/start',
  insights: '/(protected)/insights',
  sessions: '/(protected)/sessions',
};

/**
 * Mobile-native bottom navigation shell across primary MIKO protected destinations.
 */
export function ProtectedBottomNav({ activeKey }: { activeKey: ProtectedTabKey }) {
  const router = useRouter();

  return (
    <MikoTabBar
      items={TAB_ITEMS}
      activeKey={activeKey}
      onSelect={(key) => {
        if (key === activeKey) {
          return;
        }
        const target = TAB_ROUTES[key as ProtectedTabKey];
        if (target) {
          if (key === 'log') {
            router.push(target as never);
          } else {
            router.replace(target as never);
          }
        }
      }}
    />
  );
}
