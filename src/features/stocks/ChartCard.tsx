// The chart card: the chart area on top (loading, error with Retry, empty, or the chart) and the
// period selector below. The selector stays on screen in every state, so the user can switch period
// while a load is running or after a failure.
import { memo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { makeStyles, sizes, useTheme, useThemedStyles } from '../../theme';
import { PeriodSelector } from './PeriodSelector';
import { PriceChart } from './PriceChart';
import type { HistoryPoint, Period } from './types';
import type { UseStockHistoryResult } from './useStockHistory';

type ChartCardProps = {
  period: Period;
  onPeriodChange: (period: Period) => void;
  status: UseStockHistoryResult['status'];
  points: HistoryPoint[];
  onRetry: () => void;
};

const createStyles = makeStyles(({ colors, typography, spacing, radius }) => ({
  card: {
    gap: spacing.gutterLg,
    padding: spacing.gutterLg,
    borderWidth: sizes.border,
    borderColor: colors.outlineVariant,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceContainerLowest,
  },
  area: { height: sizes.chartHeight, alignItems: 'center', justifyContent: 'center', gap: spacing.gutterMd },
  message: { ...typography.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center' },
}));

function Message({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.area} aria-live="polite">
      <Text style={styles.message}>{text}</Text>
      {onRetry ? <PrimaryButton label="Retry" icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
}

function ChartArea({ status, points, onRetry }: Pick<ChartCardProps, 'status' | 'points' | 'onRetry'>) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  if (status === 'loading') {
    return (
      <View style={styles.area}>
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Loading chart" />
      </View>
    );
  }
  if (status === 'error') return <Message text="Unable to load the chart." onRetry={onRetry} />;
  if (points.length === 0) return <Message text="No data for this period." />;
  return <PriceChart points={points} />;
}

export const ChartCard = memo(function ChartCard({
  period,
  onPeriodChange,
  status,
  points,
  onRetry,
}: ChartCardProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.card}>
      <ChartArea status={status} points={points} onRetry={onRetry} />
      <PeriodSelector period={period} onChange={onPeriodChange} />
    </View>
  );
});
