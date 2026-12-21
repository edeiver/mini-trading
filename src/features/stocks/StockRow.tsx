// One list row joined to the watchlist and live price stores. It reads only its own star and its own
// price, so other rows do not re-render. While mounted it keeps its symbol subscribed on the socket.
import { useRouter } from 'expo-router';
import { memo, useCallback, useMemo } from 'react';
import { Pressable } from 'react-native';

import { formatPrice } from '../../utils/money';
import { useDisplayPrice, useLiveSubscription } from '../live/useDisplayPrice';
import { useIsStarred } from '../watchlist/watchlistStore';
import { StockRowView } from './StockRowView';
import type { StockSummary } from './types';

type StockRowProps = {
  stock: StockSummary;
  isFirst: boolean;
  isLast: boolean;
  onToggleStar: (symbol: string) => void;
};

export const StockRow = memo(function StockRow({ stock, isFirst, isLast, onToggleStar }: StockRowProps) {
  const isStarred = useIsStarred(stock.symbol);
  useLiveSubscription(stock.symbol);
  const priceCents = useDisplayPrice(stock.symbol, stock.priceCents);
  // The change of the day follows the live price: it is worked out from this price and the prev close.
  const liveStock = useMemo(() => ({ ...stock, priceCents }), [stock, priceCents]);
  const router = useRouter();
  const { symbol } = stock;

  const handleOpen = useCallback(
    () => router.push({ pathname: '/stock/[symbol]', params: { symbol } }),
    [router, symbol],
  );
  // The star inside the row is not reachable by a screen reader (the row is one element), so it is an action.
  const actions = useMemo(
    () => [{ name: 'toggleStar', label: isStarred ? 'Remove from watchlist' : 'Add to watchlist' }],
    [isStarred],
  );
  const handleAction = useCallback(() => onToggleStar(symbol), [onToggleStar, symbol]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${symbol}, ${stock.name}, ${formatPrice(priceCents)}`}
      accessibilityActions={actions}
      onAccessibilityAction={handleAction}
      onPress={handleOpen}
    >
      <StockRowView
        stock={liveStock}
        isFirst={isFirst}
        isLast={isLast}
        isStarred={isStarred}
        onToggleStar={onToggleStar}
      />
    </Pressable>
  );
});
