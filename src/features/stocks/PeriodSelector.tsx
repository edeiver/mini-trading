// Segmented control for the chart period (1D, 1W, 1M, 1Y). It holds no state: the parent says which
// period is selected and what a press does. Each segment is at least 44pt high.
import { memo, useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles, sizes, useThemedStyles } from '../../theme';
import { PERIODS, type Period } from './types';

type PeriodSelectorProps = { period: Period; onChange: (period: Period) => void };

const createStyles = makeStyles(({ colors, typography, spacing, radius }) => ({
  group: {
    flexDirection: 'row',
    gap: spacing.gutterXs,
    padding: spacing.gutterXs,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceContainerLow,
  },
  tab: {
    flex: 1,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.default,
  },
  selectedTab: { backgroundColor: colors.primary },
  label: { ...typography.labelLg, color: colors.onSurfaceVariant },
  selectedLabel: { color: colors.onPrimary },
}));

type PeriodTabProps = { period: Period; selected: boolean; onSelect: (period: Period) => void };

const PeriodTab = memo(function PeriodTab({ period, selected, onSelect }: PeriodTabProps) {
  const styles = useThemedStyles(createStyles);
  const handlePress = useCallback(() => onSelect(period), [onSelect, period]);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={period}
      accessibilityState={{ selected }}
      onPress={handlePress}
      style={[styles.tab, selected && styles.selectedTab]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>{period}</Text>
    </Pressable>
  );
});

export const PeriodSelector = memo(function PeriodSelector({ period, onChange }: PeriodSelectorProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View accessibilityRole="tablist" accessibilityLabel="Chart timeframe" style={styles.group}>
      {PERIODS.map((item) => (
        <PeriodTab key={item} period={item} selected={item === period} onSelect={onChange} />
      ))}
    </View>
  );
});
