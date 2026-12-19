// One row of the stock list: symbol and name on the left, price on the right.
// The row draws its own slice of the card (side borders, top hairline, corners on the ends).
import { memo } from 'react';
import { Text, View } from 'react-native';

import { makeStyles, sizes, useThemedStyles } from '../../theme';
import { formatPrice } from '../../utils/money';
import type { StockSummary } from './types';

type StockRowViewProps = { stock: StockSummary; isFirst: boolean; isLast: boolean };

const createStyles = makeStyles(({ colors, typography, tabularNums, spacing, radius }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    minHeight: sizes.rowMinHeight,
    paddingLeft: spacing.gutterMd,
    paddingRight: spacing.gutterXs,
    paddingVertical: spacing.gutterSm,
    borderTopWidth: sizes.border,
    borderLeftWidth: sizes.border,
    borderRightWidth: sizes.border,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  first: { borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  last: {
    borderBottomWidth: sizes.border,
    borderBottomLeftRadius: radius.md,
    borderBottomRightRadius: radius.md,
  },
  info: { flex: 1, minWidth: 0 },
  symbol: { ...typography.monoMd, color: colors.onSurface },
  name: { ...typography.bodySm, color: colors.onSurfaceVariant },
  price: { ...typography.monoMd, ...tabularNums, color: colors.onSurface, textAlign: 'right', flexShrink: 0 },
}));

export const StockRowView = memo(function StockRowView({ stock, isFirst, isLast }: StockRowViewProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.row, isFirst && styles.first, isLast && styles.last]}>
      <View style={styles.info}>
        <Text style={styles.symbol}>{stock.symbol}</Text>
        <Text style={styles.name} numberOfLines={1}>
          {stock.name}
        </Text>
      </View>
      <Text style={styles.price}>{formatPrice(stock.priceCents)}</Text>
    </View>
  );
});
