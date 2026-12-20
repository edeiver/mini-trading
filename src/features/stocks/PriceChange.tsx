// Day change of a stock as a signed percent: green when up, red when down, neutral otherwise.
import { memo } from 'react';
import { Text } from 'react-native';

import { makeStyles, useThemedStyles } from '../../theme';
import { changeBasisPoints, formatPercent } from '../../utils/money';

type PriceChangeProps = { priceCents: number; prevCloseCents: number };

const createStyles = makeStyles(({ colors, typography, tabularNums }) => ({
  change: { ...typography.labelMd, ...tabularNums, textAlign: 'right' },
  up: { color: colors.gain },
  down: { color: colors.loss },
  flat: { color: colors.onSurfaceVariant },
}));

export const PriceChange = memo(function PriceChange({ priceCents, prevCloseCents }: PriceChangeProps) {
  const styles = useThemedStyles(createStyles);
  const basisPoints = changeBasisPoints(priceCents, prevCloseCents);
  let tone = styles.flat;
  if (basisPoints > 0) tone = styles.up;
  if (basisPoints < 0) tone = styles.down;

  return <Text style={[styles.change, tone]}>{formatPercent(basisPoints)}</Text>;
});
