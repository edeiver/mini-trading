// The stock list from the server. While loading or on error the list is empty:
// the real loading / error states come in a later step.
import { useRequest } from '../../hooks/useRequest';
import { fetchStocks } from './api';
import type { StockSummary } from './types';

const NONE: StockSummary[] = [];

export function useStocks(): { stocks: StockSummary[] } {
  const { data } = useRequest(fetchStocks, []);
  return { stocks: data ?? NONE };
}
