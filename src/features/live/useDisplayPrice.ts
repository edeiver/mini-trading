// What a row needs from the live feed: ask the server for its symbol while it is mounted, and show
// the live price once the first tick arrives (the REST price until then).
import { useEffect } from 'react';

import { usePrice } from './priceStore';
import { socketClient } from './socketClient';

/** Counted: two rows with the same symbol (Markets and Watchlist) share one subscription. */
export function useLiveSubscription(symbol: string): void {
  useEffect(() => socketClient.subscribe(symbol), [symbol]);
}

export function useDisplayPrice(symbol: string, restPriceCents: number): number {
  return usePrice(symbol) ?? restPriceCents;
}
