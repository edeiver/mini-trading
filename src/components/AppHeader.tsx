// App header: logo, title and connection badge, below the top safe area (notch / status bar).
import { useMemo } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useConnectionStatus } from '../features/live/priceStore';
import { makeStyles, sizes, useTheme, useThemedStyles } from '../theme';
import { StatusBadge } from './StatusBadge';

const createStyles = makeStyles(({ colors, typography, spacing }) => ({
  safeTop: { backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterMd,
    borderBottomWidth: sizes.border,
    borderBottomColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.gutterSm },
  title: { ...typography.headlineMd, color: colors.onSurface },
}));

// The inset depends on the device, so this style is built at runtime, once per inset value.
const belowTopInset = (top: number): ViewStyle => ({ paddingTop: top });

// Logo paths copied from the code.html header svg (24x24 viewBox).
function Logo({ color }: { color: string }) {
  return (
    <Svg width={sizes.logo} height={sizes.logo} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Rect x={2} y={2} width={20} height={20} rx={6} fill={color} fillOpacity={0.12} />
      <Path
        d="M6.5 15.5L10.2 11.2L13.1 13.4L17.5 8.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={17.5} cy={8.5} r={1.5} fill={color} />
    </Svg>
  );
}

export function AppHeader() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { top } = useSafeAreaInsets();
  const status = useConnectionStatus();
  const inset = useMemo(() => belowTopInset(top), [top]);

  return (
    <View style={[styles.safeTop, inset]}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Logo color={colors.primary} />
          <Text style={styles.title} accessibilityRole="header">
            Mini Trading
          </Text>
        </View>
        <StatusBadge status={status} />
      </View>
    </View>
  );
}
