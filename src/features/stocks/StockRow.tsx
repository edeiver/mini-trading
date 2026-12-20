// One list row joined to the watchlist store. It reads only its own star, so other rows do not re-render.
import { memo } from 'react';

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

  return (
    <StockRowView
      stock={stock}
      isFirst={isFirst}
      isLast={isLast}
      isStarred={isStarred}
      onToggleStar={onToggleStar}
    />
  );
});
