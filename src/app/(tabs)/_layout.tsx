import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';

import { FloatingTabBar } from '../../components/FloatingTabBar';

// `Tabs` calls `tabBar` as a plain function, so it must return an element (not run hooks itself).
const renderTabBar = (props: BottomTabBarProps) => <FloatingTabBar {...props} />;

export default function TabsLayout() {
  return (
    <Tabs tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Markets' }} />
      <Tabs.Screen name="watchlist" options={{ title: 'Watchlist' }} />
    </Tabs>
  );
}
