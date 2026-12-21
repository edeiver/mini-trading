// Top of the detail body: exchange and connection badge, the big price, and the change of the day.
// It only draws what it is given; the live price comes from the parent.
import { memo } from 'react';
import { Text, View } from 'react-native';

import { StatusBadge, type BadgeStatus } from '../../components/StatusBadge';
import { makeStyles, useThemedStyles } from '../../theme';
import { changeBasisPoints, formatPercent, formatPrice, formatSignedPrice } from '../../utils/money';

type PriceHeaderProps = {
  exchange: string;
  priceCents: number;
  prevCloseCents: number;
  status: BadgeStatus;
};

const createStyles = makeStyles(({ colors, typography, tabularNums, spacing }) => ({
  container: { gap: spacing.gutterXs, paddingHorizontal: spacing.gutterXs },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  exchange: { ...typography.labelMd, color: colors.onSurfaceVariant },
  price: { ...typography.displayLgMobile, ...tabularNums, color: colors.onSurface },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.gutterSm },
  change: { ...typography.labelLg, ...tabularNums },
  up: { color: colors.gain },
  down: { color: colors.loss },
  flat: { color: colors.onSurfaceVariant },
  period: { ...typography.bodySm, color: colors.onSurfaceVariant },
}));

export const PriceHeader = memo(function PriceHeader({
  exchange,
  priceCents,
  prevCloseCents,
  status,
}: PriceHeaderProps) {
  const styles = useThemedStyles(createStyles);
  const basisPoints = changeBasisPoints(priceCents, prevCloseCents);
  const diff = formatSignedPrice(priceCents - prevCloseCents);
  let tone = styles.flat;
  if (basisPoints > 0) tone = styles.up;
  if (basisPoints < 0) tone = styles.down;

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <Text style={styles.exchange}>{`${exchange} · US Equity`}</Text>
        <StatusBadge status={status} />
      </View>
      <Text style={styles.price}>{formatPrice(priceCents)}</Text>
      <View style={styles.changeRow}>
        <Text style={[styles.change, tone]}>{`${diff} (${formatPercent(basisPoints)})`}</Text>
        <Text style={styles.period}>Today</Text>
      </View>
    </View>
  );
});
