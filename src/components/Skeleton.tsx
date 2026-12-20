// One static placeholder block. The pulse is not here: the list that holds the blocks fades them together.
import { memo, useMemo } from 'react';
import { View } from 'react-native';

import { makeStyles, useThemedStyles } from '../theme';

type SkeletonProps = {
  width: number;
  height: number;
  // `strong` is the darker block (symbol, price); `round` is the circle (star).
  strong?: boolean;
  round?: boolean;
};

const createStyles = makeStyles(({ colors, radius }) => ({
  soft: { backgroundColor: colors.surfaceContainer, borderRadius: radius.sm },
  strong: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radius.sm,
  },
  round: { borderRadius: radius.full },
}));

export const Skeleton = memo(function Skeleton({
  width,
  height,
  strong = false,
  round = false,
}: SkeletonProps) {
  const styles = useThemedStyles(createStyles);
  // The size changes per block, so this style is built here and kept between renders.
  const size = useMemo(() => ({ width, height }), [width, height]);

  return <View style={[strong ? styles.strong : styles.soft, round && styles.round, size]} />;
});
