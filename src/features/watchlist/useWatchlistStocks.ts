// The starred stocks: the server list filtered by the store, in server order.
// It stays `loading` until the saved stars are read too, so no row shows a wrong star.
import { useMemo } from 'react';

import { useStocks } from '../stocks/useStocks';
import type { StockSummary } from '../stocks/types';
import { useStarredSymbols, useWatchlistHydrated } from './watchlistStore';

type UseWatchlistStocksResult = {
  status: 'loading' | 'error' | 'success';
  stocks: StockSummary[];
  retry: () => void;
};

export function useWatchlistStocks(): UseWatchlistStocksResult {
  const { status, stocks, retry } = useStocks();
  const starred = useStarredSymbols();
  const hydrated = useWatchlistHydrated();
  const starredStocks = useMemo(
    () => stocks.filter((stock) => starred[stock.symbol]),
    [stocks, starred],
  );

  return { status: hydrated ? status : 'loading', stocks: starredStocks, retry };
}
