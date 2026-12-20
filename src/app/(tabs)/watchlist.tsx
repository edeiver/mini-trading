// Watchlist screen: the starred stocks, with the same states as Markets.
import { useCallback } from 'react';

import { StateMessage } from '../../components/StateMessage';
import { StatePage } from '../../components/StatePage';
import { StockList } from '../../features/stocks/StockList';
import { StockListSkeleton } from '../../features/stocks/StockListSkeleton';
import { useWatchlistStocks } from '../../features/watchlist/useWatchlistStocks';

const TITLE = 'Watchlist';

export default function Watchlist() {
  const { status, stocks, retry } = useWatchlistStocks();
  const handleRetry = useCallback(() => retry(), [retry]);

  if (status === 'loading') {
    return (
      <StatePage title={TITLE} meta="Loading prices">
        <StockListSkeleton />
      </StatePage>
    );
  }
  if (status === 'error') {
    return (
      <StatePage title={TITLE} meta="">
        <StateMessage
          icon="cloud-off"
          title="Unable to load live prices"
          text="Check your internet connection and try refreshing the market feed."
          onRetry={handleRetry}
          announce
        />
      </StatePage>
    );
  }
  if (stocks.length === 0) {
    return (
      <StatePage title={TITLE} meta="0 starred">
        <StateMessage
          icon="star-border"
          tone="neutral"
          title="No favourites yet"
          text="Tap the star on any stock in Markets to follow it here."
        />
      </StatePage>
    );
  }
  return <StockList title={TITLE} meta={`${stocks.length} starred`} stocks={stocks} />;
}
