// Loading placeholder for the Markets list: the same card as the list, with 7 pulsing rows.
import { memo, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

import { Skeleton } from '../../components/Skeleton';
import { makeStyles, motion, sizes, useThemedStyles } from '../../theme';
import { opacity } from '../../theme/tokens';

// Bar widths per row, read from stock_list_loading/code.html (Tailwind w-N is N * 4).
const ROWS = [
  { symbol: 56, name: 112 },
  { symbol: 64, name: 144 },
  { symbol: 56, name: 96 },
  { symbol: 64, name: 128 },
  { symbol: 56, name: 112 },
  { symbol: 56, name: 144 },
  { symbol: 48, name: 96 },
] as const;
const PRICE_WIDTH = 64; // `w-16`
const CHANGE_WIDTH = 48; // `w-12`

const createStyles = makeStyles(({ colors, spacing, radius }) => ({
  card: {
    overflow: 'hidden',
    borderWidth: sizes.border,
    borderColor: colors.outlineVariant,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceContainerLowest,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterMd,
    minHeight: sizes.rowMinHeight,
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterSm,
  },
  divided: {
    borderTopWidth: sizes.border,
    borderTopColor: colors.outlineVariant,
  },
  left: { flex: 1, gap: spacing.gutterXs },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.gutterMd },
  quote: { alignItems: 'flex-end', gap: spacing.gutterXs },
}));

// One shared opacity value: every block fades together, so the group stays in phase.
// One native loop for the whole list, stopped when the list unmounts.
function usePulse(): Animated.Value {
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const half = {
      duration: motion.skeletonPulse.duration / 2,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    };
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { ...half, toValue: opacity.skeletonPulseLow }),
        Animated.timing(pulse, { ...half, toValue: 1 }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return pulse;
}

export const StockListSkeleton = memo(function StockListSkeleton() {
  const styles = useThemedStyles(createStyles);
  const pulse = usePulse();
  // The shared value goes in a style object made once, so the rows do not rebuild it.
  const fade = useMemo(() => ({ opacity: pulse }), [pulse]);

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel="Loading stocks"
      accessibilityState={{ busy: true }}
    >
      {ROWS.map((row, index) => (
        <View key={index} style={index > 0 && styles.divided}>
          <Animated.View style={[styles.row, fade]}>
            <View style={styles.left}>
              <Skeleton strong width={row.symbol} height={sizes.skeletonBarLg} />
              <Skeleton width={row.name} height={sizes.skeletonBarSm} />
            </View>
            <View style={styles.right}>
              <View style={styles.quote}>
                <Skeleton strong width={PRICE_WIDTH} height={sizes.skeletonBarLg} />
                <Skeleton width={CHANGE_WIDTH} height={sizes.skeletonBarSm} />
              </View>
              <Skeleton round width={sizes.skeletonAvatar} height={sizes.skeletonAvatar} />
            </View>
          </Animated.View>
        </View>
      ))}
    </View>
  );
});
