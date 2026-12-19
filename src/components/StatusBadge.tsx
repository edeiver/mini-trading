// Connection badge: dot + label. `offline` has no design yet and is added in the live step.
import { memo } from 'react';
import { Text, View } from 'react-native';

import { makeStyles, useThemedStyles } from '../theme';

export type BadgeStatus = 'live' | 'syncing';

const LABELS: Record<BadgeStatus, string> = { live: 'Live', syncing: 'Syncing' };

const createStyles = makeStyles(({ colors, typography, spacing, radius }) => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
    paddingHorizontal: spacing.gutterSm,
    paddingVertical: spacing.gutterXs,
    borderRadius: radius.full,
  },
  dot: { width: spacing.gutterSm, height: spacing.gutterSm, borderRadius: radius.full },
  label: typography.labelSm,
  syncingBadge: { backgroundColor: colors.surfaceContainer },
  syncingDot: { backgroundColor: colors.outline },
  syncingLabel: { color: colors.onSurfaceVariant },
  liveBadge: { backgroundColor: colors.gainContainer },
  liveDot: { backgroundColor: colors.gain },
  liveLabel: { color: colors.onGainContainer },
}));

// Style keys per status: adding `offline` later is one new entry here and three styles above.
const STYLE_KEYS = {
  live: { badge: 'liveBadge', dot: 'liveDot', label: 'liveLabel' },
  syncing: { badge: 'syncingBadge', dot: 'syncingDot', label: 'syncingLabel' },
} as const;

export const StatusBadge = memo(function StatusBadge({ status }: { status: BadgeStatus }) {
  const styles = useThemedStyles(createStyles);
  const keys = STYLE_KEYS[status];

  return (
    <View
      accessible
      role="status"
      accessibilityLabel={LABELS[status]}
      accessibilityLiveRegion="polite"
      style={[styles.badge, styles[keys.badge]]}
    >
      <View style={[styles.dot, styles[keys.dot]]} />
      <Text style={[styles.label, styles[keys.label]]}>{LABELS[status]}</Text>
    </View>
  );
});
