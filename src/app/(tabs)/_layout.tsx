import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { View } from 'react-native';

import { AppHeader } from '../../components/AppHeader';
import { FloatingTabBar } from '../../components/FloatingTabBar';
import { makeStyles, useThemedStyles } from '../../theme';

const createStyles = makeStyles(({ colors }) => ({
  container: { flex: 1, backgroundColor: colors.background },
}));

// `Tabs` calls `tabBar` as a plain function, so it must return an element (not run hooks itself).
const renderTabBar = (props: BottomTabBarProps) => <FloatingTabBar {...props} />;

export default function TabsLayout() {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container}>
      <AppHeader />
      <Tabs tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: 'Markets' }} />
        <Tabs.Screen name="watchlist" options={{ title: 'Watchlist' }} />
      </Tabs>
    </View>
  );
}
