// One row of the stock list: symbol and name on the left, price on the right.
// The row draws its own slice of the card (side borders, top hairline, corners on the ends).
import { memo } from 'react';
import { Text, View } from 'react-native';

import { makeStyles, sizes, useThemedStyles } from '../../theme';
import { formatPrice } from '../../utils/money';
import { PriceChange } from './PriceChange';
import { StarButton } from './StarButton';
import type { StockSummary } from './types';

type StockRowViewProps = {
  stock: StockSummary;
  isFirst: boolean;
  isLast: boolean;
  isStarred: boolean;
  onToggleStar: (symbol: string) => void;
};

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
  quote: { alignItems: 'flex-end', flexShrink: 0 },
  price: { ...typography.monoMd, ...tabularNums, color: colors.onSurface, textAlign: 'right' },
}));

export const StockRowView = memo(function StockRowView({
  stock,
  isFirst,
  isLast,
  isStarred,
  onToggleStar,
}: StockRowViewProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.row, isFirst && styles.first, isLast && styles.last]}>
      <View style={styles.info}>
        <Text style={styles.symbol}>{stock.symbol}</Text>
        <Text style={styles.name} numberOfLines={1}>
          {stock.name}
        </Text>
      </View>
      <View style={styles.quote}>
        <Text style={styles.price}>{formatPrice(stock.priceCents)}</Text>
        <PriceChange priceCents={stock.priceCents} prevCloseCents={stock.prevCloseCents} />
      </View>
      <StarButton symbol={stock.symbol} isStarred={isStarred} onToggle={onToggleStar} />
    </View>
  );
});
