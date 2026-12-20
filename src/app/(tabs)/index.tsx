// Markets screen: picks what to show from the request status (loading, error, empty or the list).
import { useCallback } from 'react';

import { StateMessage } from '../../components/StateMessage';
import { StatePage } from '../../components/StatePage';
import { StockList } from '../../features/stocks/StockList';
import { StockListSkeleton } from '../../features/stocks/StockListSkeleton';
import { useStocks } from '../../features/stocks/useStocks';
import { useWatchlistHydrated } from '../../features/watchlist/watchlistStore';

const TITLE = 'US Stocks';

export default function Markets() {
  const { status, stocks, retry } = useStocks();
  const hydrated = useWatchlistHydrated();
  const handleRetry = useCallback(() => retry(), [retry]);

  // Wait for the saved stars too, so no row shows a wrong star.
  if (status === 'loading' || !hydrated) {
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
      <StatePage title={TITLE} meta="0 equities">
        <StateMessage
          icon="show-chart"
          tone="neutral"
          title="No stocks available"
          text="There are no stocks to show right now."
        />
      </StatePage>
    );
  }
  return <StockList title={TITLE} meta={`${stocks.length} equities`} stocks={stocks} />;
}
