// Floating pill tab bar, positioned above the bottom safe area (home indicator / gesture bar).
import { MaterialIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { type ComponentProps, memo, useMemo } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, sizes, spacing, useTheme, useThemedStyles } from '../theme';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

// Icon per route name; the watchlist star is filled while its tab is active (as in the design).
const ICONS: Partial<Record<string, { active: IconName; inactive: IconName }>> = {
  index: { active: 'show-chart', inactive: 'show-chart' },
  watchlist: { active: 'star', inactive: 'star-outline' },
};

const BAR_HEIGHT = sizes.touchTarget + 2 * spacing.gutterXs + 2 * sizes.border;

/** Space a scroll view must leave at its bottom so the last item clears the bar. */
export function useTabBarSpace(): number {
  const { bottom } = useSafeAreaInsets();
  return BAR_HEIGHT + 2 * spacing.gutterLg + bottom;
}

const createStyles = makeStyles(({ colors, typography, spacing: space, radius, shadow }) => ({
  wrapper: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gutterXs,
    padding: space.gutterXs,
    borderRadius: radius.full,
    borderWidth: sizes.border,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    boxShadow: shadow.floating,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gutterSm,
    minHeight: sizes.touchTarget,
    paddingHorizontal: space.gutterLg,
    borderRadius: radius.full,
  },
  tabActive: { backgroundColor: colors.primary },
  label: { ...typography.labelLg, color: colors.onSurfaceVariant },
  labelActive: { color: colors.onPrimary },
}));

// The offset depends on the device inset, so this style is built at runtime, once per inset value.
const liftedAbove = (bottom: number): ViewStyle => ({ bottom });

type TabBarItemProps = { name: string; title: string; focused: boolean; onPress: () => void };

const TabBarItem = memo(function TabBarItem({ name, title, focused, onPress }: TabBarItemProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const icon = ICONS[name];
  const color = focused ? colors.onPrimary : colors.onSurfaceVariant;

  return (
    <Pressable
      role="tab"
      accessibilityLabel={title}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      style={[styles.tab, focused && styles.tabActive]}
    >
      {icon && (
        <MaterialIcons name={focused ? icon.active : icon.inactive} size={sizes.tabIcon} color={color} />
      )}
      <Text style={[styles.label, focused && styles.labelActive]}>{title}</Text>
    </Pressable>
  );
});

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const styles = useThemedStyles(createStyles);
  const { bottom } = useSafeAreaInsets();
  const position = useMemo(() => liftedAbove(bottom + spacing.gutterLg), [bottom]);

  return (
    <View style={[styles.wrapper, position]}>
      <View style={styles.bar} role="tablist">
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const press = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <TabBarItem
              key={route.key}
              name={route.name}
              title={descriptors[route.key].options.title ?? route.name}
              focused={focused}
              onPress={press}
            />
          );
        })}
      </View>
    </View>
  );
}
